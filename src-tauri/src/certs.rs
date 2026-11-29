//! quokka's certificate authority, in Rust (rcgen), where Flipper shells out to OpenSSL.
//!
//! The trust model is Flipper's:
//! - `ca.crt` / `ca.key`: our CA, made once and kept in `~/.config/quokka/certs` (0700).
//! - The server certificate (CN=localhost) is signed by that CA at every launch, in memory only.
//! - During the certificate exchange the app sends a CSR (subject CN = its bundle id / package name).
//!   We sign it and put `sonarCA.crt` (our CA) and `device.crt` (its certificate) in the app's sandbox,
//!   at the `destination` the app named. The app then connects to the secure port with that certificate,
//!   and we only accept client certificates our CA signed.
//!
//! An app that still holds Flipper's certificates fails the TLS handshake twice, then redoes the exchange
//! with us (FlipperConnectionManagerImpl::isCertificateExchangeNeeded), so moving from Flipper needs no steps.

use std::sync::Arc;

use rcgen::{
    BasicConstraints, CertificateParams, DistinguishedName, DnType, ExtendedKeyUsagePurpose, IsCa, Issuer, KeyPair,
    KeyUsagePurpose, PublicKeyData, SanType, SerialNumber, SignatureAlgorithm,
};
use rustls::pki_types::{CertificateDer, PrivateKeyDer, PrivatePkcs8KeyDer};
use time::{Duration, OffsetDateTime};
use x509_parser::prelude::FromDer;

use crate::paths;

/// Same subject as Flipper's CA, so a look at the app's sonarCA.crt still says what it is.
const CA_ORG: &str = "quokka";
const CA_CN: &str = "quokkaCA";
/// Device file names the SDKs look for (certificate-utils.tsx).
pub const DEVICE_CA_FILE: &str = "sonarCA.crt";
pub const DEVICE_CLIENT_CERT_FILE: &str = "device.crt";
pub const CSR_FILE: &str = "app.csr";

pub struct Authority {
    pub ca_pem: String,
    #[allow(dead_code)] // the tests verify client certificates against it
    ca_der: CertificateDer<'static>,
    issuer: Issuer<'static, KeyPair>,
    pub server: Arc<rustls::ServerConfig>,
    pub ca_not_after: i64,
}

fn now() -> OffsetDateTime {
    OffsetDateTime::now_utc()
}

fn random_serial() -> SerialNumber {
    let mut b = [0u8; 16];
    let _ = rustls::crypto::ring::default_provider().secure_random.fill(&mut b);
    b[0] &= 0x7f; // positive
    SerialNumber::from_slice(&b)
}

fn pem_to_der(pem: &str) -> Result<Vec<u8>, String> {
    let (_, p) = x509_parser::pem::parse_x509_pem(pem.as_bytes()).map_err(|e| format!("Not PEM: {e}"))?;
    Ok(p.contents)
}

/// Seconds since the epoch at which a PEM certificate expires.
fn not_after(pem: &str) -> Result<i64, String> {
    let der = pem_to_der(pem)?;
    let (_, cert) = x509_parser::parse_x509_certificate(&der).map_err(|e| format!("Bad certificate: {e}"))?;
    Ok(cert.validity().not_after.timestamp())
}

fn make_ca() -> Result<(String, String), String> {
    let key = KeyPair::generate().map_err(|e| e.to_string())?;
    let mut params = CertificateParams::default();
    let mut dn = DistinguishedName::new();
    dn.push(DnType::OrganizationName, CA_ORG);
    dn.push(DnType::CommonName, CA_CN);
    params.distinguished_name = dn;
    params.is_ca = IsCa::Ca(BasicConstraints::Unconstrained);
    params.key_usages = vec![KeyUsagePurpose::KeyCertSign, KeyUsagePurpose::CrlSign, KeyUsagePurpose::DigitalSignature];
    params.not_before = now() - Duration::days(1);
    params.not_after = now() + Duration::days(3650);
    params.serial_number = Some(random_serial());
    let cert = params.self_signed(&key).map_err(|e| e.to_string())?;
    Ok((cert.pem(), key.serialize_pem()))
}

impl Authority {
    /// Loads the CA (making a new one when missing, unreadable, or ending within a day) and signs a fresh
    /// server certificate for this run.
    pub fn load_or_create() -> Result<Self, String> {
        let dir = paths::certs_dir()?;
        let (ca_crt, ca_key) = (dir.join("ca.crt"), dir.join("ca.key"));
        let existing = match (std::fs::read_to_string(&ca_crt), std::fs::read_to_string(&ca_key)) {
            (Ok(c), Ok(k)) => match not_after(&c) {
                Ok(t) if t > now().unix_timestamp() + 86_400 => Some((c, k)),
                _ => None,
            },
            _ => None,
        };
        let (ca_pem, key_pem) = match existing {
            Some(v) => v,
            None => {
                let (c, k) = make_ca()?;
                paths::write_atomic(&ca_key, k.as_bytes())?;
                #[cfg(unix)]
                {
                    use std::os::unix::fs::PermissionsExt;
                    let _ = std::fs::set_permissions(&ca_key, std::fs::Permissions::from_mode(0o600));
                }
                paths::write_atomic(&ca_crt, c.as_bytes())?;
                (c, k)
            }
        };
        Self::from_pem(ca_pem, &key_pem)
    }

    fn from_pem(ca_pem: String, key_pem: &str) -> Result<Self, String> {
        let ca_key = KeyPair::from_pem(key_pem).map_err(|e| format!("CA key: {e}"))?;
        let issuer = Issuer::from_ca_cert_pem(&ca_pem, ca_key).map_err(|e| format!("CA certificate: {e}"))?;
        let ca_der = CertificateDer::from(pem_to_der(&ca_pem)?);
        let ca_not_after = not_after(&ca_pem)?;

        // server certificate: CN=localhost, SAN localhost and the loopback addresses (apps connect through
        // adb reverse or the simulator's shared loopback). Apple wants SAN + serverAuth + under 825 days.
        let server_key = KeyPair::generate().map_err(|e| e.to_string())?;
        let mut params = CertificateParams::new(vec!["localhost".to_string()]).map_err(|e| e.to_string())?;
        params.subject_alt_names.push(SanType::IpAddress("127.0.0.1".parse().unwrap()));
        params.subject_alt_names.push(SanType::IpAddress("::1".parse().unwrap()));
        let mut dn = DistinguishedName::new();
        dn.push(DnType::OrganizationName, CA_ORG);
        dn.push(DnType::CommonName, "localhost");
        params.distinguished_name = dn;
        params.key_usages = vec![KeyUsagePurpose::DigitalSignature, KeyUsagePurpose::KeyEncipherment];
        params.extended_key_usages = vec![ExtendedKeyUsagePurpose::ServerAuth];
        params.not_before = now() - Duration::days(1);
        params.not_after = now() + Duration::days(397);
        params.serial_number = Some(random_serial());
        params.use_authority_key_identifier_extension = true;
        let server_cert = params.signed_by(&server_key, &issuer).map_err(|e| e.to_string())?;

        let provider = Arc::new(rustls::crypto::ring::default_provider());
        let mut roots = rustls::RootCertStore::empty();
        roots.add(ca_der.clone()).map_err(|e| format!("CA certificate: {e}"))?;
        let verifier = rustls::server::WebPkiClientVerifier::builder_with_provider(Arc::new(roots), provider.clone())
            .build()
            .map_err(|e| format!("Client verifier: {e}"))?;
        let server = rustls::ServerConfig::builder_with_provider(provider)
            .with_safe_default_protocol_versions()
            .map_err(|e| e.to_string())?
            .with_client_cert_verifier(verifier)
            .with_single_cert(
                vec![server_cert.der().clone(), ca_der.clone()],
                PrivateKeyDer::Pkcs8(PrivatePkcs8KeyDer::from(server_key.serialize_der())),
            )
            .map_err(|e| format!("Server certificate: {e}"))?;

        Ok(Self { ca_pem, ca_der, issuer, server: Arc::new(server), ca_not_after })
    }

    /// Signs the app's CSR. Returns the app id from its CN and the client certificate (PEM).
    pub fn sign_csr(&self, csr: &str) -> Result<(String, String), String> {
        let req = parse_csr(csr)?;
        let mut params = CertificateParams::default();
        let mut dn = DistinguishedName::new();
        dn.push(DnType::OrganizationName, "Flipper");
        dn.push(DnType::CommonName, req.cn.clone());
        params.distinguished_name = dn;
        params.key_usages = vec![KeyUsagePurpose::DigitalSignature, KeyUsagePurpose::KeyEncipherment];
        params.extended_key_usages = vec![ExtendedKeyUsagePurpose::ClientAuth];
        params.not_before = now() - Duration::days(1);
        params.not_after = now() + Duration::days(365);
        params.serial_number = Some(random_serial());
        params.use_authority_key_identifier_extension = true;
        let cert = params.signed_by(&req, &self.issuer).map_err(|e| format!("Could not sign the CSR: {e}"))?;
        Ok((req.cn, cert.pem()))
    }

    #[allow(dead_code)]
    pub fn ca_der(&self) -> &CertificateDer<'static> {
        &self.ca_der
    }
}

/// The app's public key, as its CSR carried it: what we sign into its certificate.
struct CsrKey {
    cn: String,
    raw: Vec<u8>,
    alg: &'static SignatureAlgorithm,
}

impl PublicKeyData for CsrKey {
    fn der_bytes(&self) -> &[u8] {
        &self.raw
    }
    fn algorithm(&self) -> &'static SignatureAlgorithm {
        self.alg
    }
}

/// Flipper strips carriage returns and surrounding blanks before comparing or using a CSR.
pub fn sanitize(s: &str) -> String {
    s.replace('\r', "").trim().to_string()
}

/// Only names a shell can't misread: they become `run-as '<name>'` arguments (androidContainerUtility.tsx).
pub fn valid_app_name(s: &str) -> bool {
    !s.is_empty() && s.chars().all(|c| c.is_ascii_alphanumeric() || c == '_' || c == '.' || c == '-')
}

fn parse_csr(csr: &str) -> Result<CsrKey, String> {
    use x509_parser::oid_registry::{OID_EC_P256, OID_KEY_TYPE_EC_PUBLIC_KEY, OID_NIST_EC_P384, OID_PKCS1_RSAENCRYPTION};
    let csr = sanitize(csr);
    if csr.is_empty() {
        return Err("The app sent an empty CSR".into());
    }
    let der = pem_to_der(&csr)?;
    let (_, req) = x509_parser::certification_request::X509CertificationRequest::from_der(&der)
        .map_err(|e| format!("Bad CSR: {e}"))?;
    let info = &req.certification_request_info;
    let cn = info
        .subject
        .iter_common_name()
        .next()
        .and_then(|a| a.as_str().ok())
        .ok_or("The CSR has no common name")?
        .to_string();
    if !valid_app_name(&cn) {
        return Err(format!("Disallowed app name in CSR: {cn}. Only letters, digits, '_', '.' and '-' are allowed."));
    }
    let spki = &info.subject_pki;
    let oid = &spki.algorithm.algorithm;
    let alg: &'static SignatureAlgorithm = if *oid == OID_PKCS1_RSAENCRYPTION {
        &rcgen::PKCS_RSA_SHA256
    } else if *oid == OID_KEY_TYPE_EC_PUBLIC_KEY {
        let curve = spki.algorithm.parameters.as_ref().and_then(|p| p.as_oid().ok());
        match curve {
            Some(c) if c == OID_EC_P256 => &rcgen::PKCS_ECDSA_P256_SHA256,
            Some(c) if c == OID_NIST_EC_P384 => &rcgen::PKCS_ECDSA_P384_SHA384,
            _ => return Err("The CSR uses an elliptic curve quokka does not sign".into()),
        }
    } else {
        return Err(format!("The CSR uses a key type quokka does not sign ({oid})"));
    };
    Ok(CsrKey { cn, raw: spki.subject_public_key.data.to_vec(), alg })
}

/// Just the CN, for matching a CSR to an app without signing it.
pub fn csr_app_id(csr: &str) -> Result<String, String> {
    parse_csr(csr).map(|k| k.cn)
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A CSR the way FlipperKit makes it (RSA, CN = package name) signs into a certificate that our own
    /// client verifier accepts.
    #[test]
    fn signs_a_csr_and_verifies_the_chain() {
        let (ca, key) = make_ca().unwrap();
        let auth = Authority::from_pem(ca, &key).unwrap();
        let app_key = KeyPair::generate().unwrap();
        let mut p = CertificateParams::default();
        let mut dn = DistinguishedName::new();
        dn.push(DnType::CommonName, "com.example.app");
        p.distinguished_name = dn;
        let csr = p.serialize_request(&app_key).unwrap().pem().unwrap();
        let (cn, cert) = auth.sign_csr(&csr).unwrap();
        assert_eq!(cn, "com.example.app");

        let mut roots = rustls::RootCertStore::empty();
        roots.add(auth.ca_der().clone()).unwrap();
        let provider = Arc::new(rustls::crypto::ring::default_provider());
        let v = rustls::server::WebPkiClientVerifier::builder_with_provider(Arc::new(roots), provider).build().unwrap();
        let der = CertificateDer::from(pem_to_der(&cert).unwrap());
        v.verify_client_cert(&der, &[], rustls::pki_types::UnixTime::now()).unwrap();
    }

    #[test]
    fn rejects_shell_names() {
        assert!(valid_app_name("com.example.app_1-x"));
        assert!(!valid_app_name("a'b"));
        assert!(!valid_app_name("a b"));
    }
}
