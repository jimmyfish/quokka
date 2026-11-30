//! The profiler: one sample of an app's CPU, memory, threads and frames, read from outside the app, so it works
//! for any running app, Flipper SDK or not. Android reads `/proc` and `dumpsys` through `adb shell`; an iOS
//! simulator app is a Mac process, read with `ps`.
//!
//! CPU comes as two running totals (the process's CPU time, and the CPU time all cores had); the window turns
//! two samples into a percentage of the whole device, as Android Studio's profiler does.

use std::time::Duration;

use serde::Serialize;

use crate::core::{now_ms, Core};
use crate::{adb, ios};

#[derive(Clone, Debug, Default, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Memory {
    /// proportional set size in KB, as `dumpsys meminfo`'s App Summary
    pub total: u64,
    pub java: u64,
    pub native: u64,
    pub graphics: u64,
    pub code: u64,
    pub stack: u64,
    pub private_other: u64,
    pub system: u64,
}

#[derive(Clone, Debug, Default, Serialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Frames {
    /// frames drawn since the last sample
    pub total: u64,
    pub janky: u64,
    pub p50: Option<u32>,
    pub p90: Option<u32>,
    pub p99: Option<u32>,
}

#[derive(Clone, Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Sample {
    pub at: u64,
    /// None: the app is not running
    pub pid: Option<i64>,
    pub cpu_proc_ms: Option<f64>,
    pub cpu_total_ms: Option<f64>,
    pub cores: Option<u32>,
    pub threads: Option<u32>,
    pub rss_kb: Option<u64>,
    pub mem: Option<Memory>,
    pub frames: Option<Frames>,
}

fn valid_package(p: &str) -> bool {
    !p.is_empty() && p.len() < 256 && p.chars().all(|c| c.is_ascii_alphanumeric() || c == '.' || c == '_' || c == '-')
}

fn first_num(s: &str) -> Option<u64> {
    s.split_whitespace().next()?.parse().ok()
}

/// Reads the output of the script `android_script` builds.
fn parse_android(out: &str, at: u64) -> Sample {
    let mut s = Sample { at, ..Default::default() };
    let mut tck = 100.0;
    let mut proc_ticks = None;
    let mut total_ticks = None;
    let mut mem: Option<Memory> = None;
    let mut frames: Option<Frames> = None;
    for line in out.lines() {
        let line = line.trim();
        if line == "MEM" {
            mem = Some(Memory::default());
            continue;
        }
        if line == "GFX" {
            frames = Some(Frames::default());
            continue;
        }
        if let Some(f) = frames.as_mut() {
            if let Some((k, v)) = line.split_once(':') {
                parse_frame_line(f, k.trim(), v);
            }
            continue;
        }
        if let Some(m) = mem.as_mut() {
            if let Some((k, v)) = line.split_once(':') {
                if let Some(n) = first_num(v) {
                    match k.trim() {
                        "Java Heap" => m.java = n,
                        "Native Heap" => m.native = n,
                        "Graphics" => m.graphics = n,
                        "Code" => m.code = n,
                        "Stack" => m.stack = n,
                        "Private Other" => m.private_other = n,
                        "System" => m.system = n,
                        "TOTAL PSS" => m.total = n,
                        _ => {}
                    }
                }
            }
            continue;
        }
        if let Some(v) = line.strip_prefix("PID ") {
            s.pid = v.trim().parse().ok();
        } else if let Some(v) = line.strip_prefix("cpu ") {
            total_ticks = Some(v.split_whitespace().take(8).filter_map(|x| x.parse::<f64>().ok()).sum::<f64>());
        } else if let Some(v) = line.strip_prefix("STAT ") {
            // `pid (name) state ...`: the name may hold spaces and parentheses, so count fields after the last `)`
            if let Some(i) = v.rfind(')') {
                let f: Vec<&str> = v[i + 1..].split_whitespace().collect();
                if let (Some(u), Some(k)) = (f.get(11).and_then(|x| x.parse::<f64>().ok()), f.get(12).and_then(|x| x.parse::<f64>().ok())) {
                    proc_ticks = Some(u + k);
                }
            }
        } else if let Some(v) = line.strip_prefix("Threads:") {
            s.threads = v.trim().parse().ok();
        } else if let Some(v) = line.strip_prefix("VmRSS:") {
            s.rss_kb = first_num(v);
        } else if let Some(v) = line.strip_prefix("CORES ") {
            s.cores = v.trim().parse().ok();
        } else if let Some(v) = line.strip_prefix("TCK ") {
            if let Ok(t) = v.trim().parse::<f64>() {
                if t > 0.0 {
                    tck = t;
                }
            }
        }
    }
    s.cpu_proc_ms = proc_ticks.map(|t| t * 1000.0 / tck);
    s.cpu_total_ms = total_ticks.map(|t| t * 1000.0 / tck);
    s.mem = mem.filter(|m| m.total > 0);
    s.frames = frames;
    s
}

fn parse_frame_line(f: &mut Frames, k: &str, v: &str) {
    let ms = || v.trim().trim_end_matches("ms").trim().parse::<u32>().ok();
    match k {
        "Total frames rendered" => f.total = first_num(v).unwrap_or(0),
        "Janky frames" => f.janky = first_num(v).unwrap_or(0),
        "50th percentile" => f.p50 = ms(),
        "90th percentile" => f.p90 = ms(),
        "99th percentile" => f.p99 = ms(),
        _ => {}
    }
}

/// One `adb shell` round trip. `dumpsys gfxinfo … reset` prints the frames since the last call and starts over.
fn android_script(pkg: &str, memory: bool, frames: bool) -> String {
    let mut s = format!(
        "set -- $(pidof {pkg}); pid=$1; if [ -z \"$pid\" ]; then echo NOPID; exit 0; fi; \
         echo \"PID $pid\"; head -1 /proc/stat; echo \"STAT $(cat /proc/$pid/stat)\"; \
         grep -E '^(Threads|VmRSS):' /proc/$pid/status; echo \"CORES $(nproc 2>/dev/null)\"; echo \"TCK $(getconf CLK_TCK 2>/dev/null)\""
    );
    if memory {
        s.push_str("; echo MEM; dumpsys meminfo $pid | sed -n '/App Summary/,/TOTAL PSS/p'");
    }
    if frames {
        s.push_str(&format!("; echo GFX; dumpsys gfxinfo {pkg} reset | grep -E '^(Total frames rendered|Janky frames|[0-9]+th percentile):'"));
    }
    s
}

/// `ps -o time=`: `[[dd-]hh:]mm:ss.cc` to milliseconds.
fn ps_time_ms(t: &str) -> Option<f64> {
    let (days, rest) = match t.split_once('-') {
        Some((d, r)) => (d.trim().parse::<f64>().ok()?, r),
        None => (0.0, t),
    };
    let mut secs = 0.0;
    for part in rest.trim().split(':') {
        secs = secs * 60.0 + part.parse::<f64>().ok()?;
    }
    Some((days * 86400.0 + secs) * 1000.0)
}

async fn ios_sample(udid: &str, bundle: &str, at: u64) -> Result<Sample, String> {
    let out = ios::simctl(&["spawn", udid, "launchctl", "list"], 10).await?;
    let text = String::from_utf8_lossy(&out);
    let tag = format!("UIKitApplication:{bundle}[");
    let pid = text
        .lines()
        .filter(|l| l.contains(&tag))
        .find_map(|l| l.split_whitespace().next().and_then(|p| p.parse::<i64>().ok()));
    let Some(pid) = pid else {
        return Ok(Sample { at, ..Default::default() });
    };
    let run = |args: Vec<String>| async move {
        let out = tokio::process::Command::new("/bin/ps").args(args).kill_on_drop(true).output();
        tokio::time::timeout(Duration::from_secs(5), out).await.map_err(|_| "ps timed out".to_string())?.map_err(|e| e.to_string())
    };
    let p = pid.to_string();
    // `ps -M`: a header, then one line per thread
    let threads = run(vec!["-M".into(), "-p".into(), p.clone()]).await?;
    let rows = String::from_utf8_lossy(&threads.stdout).lines().skip(1).filter(|l| !l.trim().is_empty()).count();
    let mut s = Sample { at, pid: Some(pid), ..Default::default() };
    let cores = std::thread::available_parallelism().map(|n| n.get() as u32).unwrap_or(1);
    s.cores = Some(cores);
    s.cpu_total_ms = Some(at as f64 * cores as f64);
    s.threads = Some(rows.max(1) as u32);
    let ps1 = run(vec!["-o".into(), "rss=,time=".into(), "-p".into(), p]).await?;
    let line = String::from_utf8_lossy(&ps1.stdout).trim().to_string();
    let mut f = line.split_whitespace();
    s.rss_kb = f.next().and_then(|x| x.parse().ok());
    s.cpu_proc_ms = f.next().and_then(ps_time_ms);
    Ok(s)
}

/// One sample of the app behind `client`. `memory` and `frames` cost a `dumpsys` each (Android only).
#[tauri::command]
pub async fn profile_sample(core: tauri::State<'_, crate::commands::CoreState>, client: String, memory: bool, frames: bool) -> Result<Sample, String> {
    sample(&core.0, &client, memory, frames).await
}

async fn sample(core: &Core, client: &str, memory: bool, frames: bool) -> Result<Sample, String> {
    let info = core.client(client).and_then(|c| c.info.lock().ok().map(|i| i.clone())).ok_or("The app is no longer connected")?;
    let pkg = info.app_id.clone().filter(|s| !s.is_empty()).unwrap_or(info.app.clone());
    if !valid_package(&pkg) {
        return Err(format!("Can't profile an app named {pkg:?}"));
    }
    let dev = core.device(&info.device_id).ok_or("The app's device is gone")?;
    let at = now_ms();
    match (info.os.as_str(), dev.kind.as_str()) {
        ("Android", "emulator" | "physical") => {
            let adb = crate::core::adb_path(core).ok_or("adb not found")?;
            let out = adb::shell(&adb, &dev.serial, &android_script(&pkg, memory, frames)).await?;
            Ok(parse_android(&out, at))
        }
        ("iOS", "simulator") => ios_sample(&dev.serial, &pkg, at).await,
        _ => Err("The profiler supports only Android devices, emulators and iOS simulators".into()),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    const OUT: &str = "PID 2577
cpu  1960 1098 2811 18958 95 816 20 0 0 0
STAT 2577 (v.quokka sample)) S 386 386 0 0 -1 4194624 42408 789 1580 0 93 15 0 0 10 -10 31 0 2213
VmRSS:\t  175020 kB
Threads:\t31
CORES 4
TCK 100
MEM
 App Summary
                       Pss(KB)                        Rss(KB)
                        ------                         ------
           Java Heap:     8132                          28912
         Native Heap:    11800                          14536
                Code:     8348                         117744
               Stack:      876                            908
            Graphics:        0                              0
       Private Other:     2872
              System:    25033
             Unknown:                                   12920

           TOTAL PSS:    57061            TOTAL RSS:   175020       TOTAL SWAP PSS:    10923
GFX
Total frames rendered: 42
Janky frames: 2 (4.76%)
50th percentile: 16ms
90th percentile: 26ms
95th percentile: 32ms
99th percentile: 150ms
";

    #[test]
    fn reads_an_android_sample() {
        let s = parse_android(OUT, 7);
        assert_eq!(s.pid, Some(2577));
        assert_eq!(s.cpu_proc_ms, Some(1080.0));
        assert_eq!(s.cpu_total_ms, Some(257_580.0));
        assert_eq!((s.threads, s.rss_kb, s.cores), (Some(31), Some(175_020), Some(4)));
        let m = s.mem.unwrap();
        assert_eq!((m.total, m.java, m.native, m.code, m.stack, m.graphics, m.private_other, m.system), (57061, 8132, 11800, 8348, 876, 0, 2872, 25033));
        assert_eq!(s.frames.unwrap(), Frames { total: 42, janky: 2, p50: Some(16), p90: Some(26), p99: Some(150) });
    }

    #[test]
    fn an_app_not_running_has_no_pid() {
        assert_eq!(parse_android("NOPID\n", 1).pid, None);
    }

    #[test]
    fn reads_ps_times() {
        assert_eq!(ps_time_ms("0:01.50"), Some(1500.0));
        assert_eq!(ps_time_ms("1:02:03.00"), Some(3_723_000.0));
        assert_eq!(ps_time_ms("2-00:00:01.00"), Some(172_801_000.0));
    }

    #[test]
    fn refuses_shell_in_names() {
        assert!(valid_package("com.example.app"));
        assert!(!valid_package("a;reboot"));
        assert!(!valid_package("$(x)"));
    }
}
