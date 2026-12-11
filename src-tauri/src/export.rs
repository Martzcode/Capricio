//! Export de l'historique : le chemin vient du dialogue natif « Enregistrer sous »
//! (plugin dialog). Seules les extensions .json et .txt sont écrites.
use std::path::Path;

const MAX_BYTES: usize = 50 * 1024 * 1024;

pub fn write(path: &str, content: &str) -> Result<(), String> {
    let p = Path::new(path);
    let ext = p
        .extension()
        .and_then(|e| e.to_str())
        .map(|e| e.to_ascii_lowercase());
    if !matches!(ext.as_deref(), Some("json") | Some("txt")) {
        return Err("Format d'export non pris en charge (.json ou .txt).".into());
    }
    if content.len() > MAX_BYTES {
        return Err("Export trop volumineux.".into());
    }
    std::fs::write(p, content).map_err(|e| format!("Écriture impossible : {e}"))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn writes_allowed_extensions_only() {
        let dir = std::env::temp_dir();
        let ok = dir.join("capricio_export_test.json");
        write(ok.to_str().unwrap(), "[]").unwrap();
        assert_eq!(std::fs::read_to_string(&ok).unwrap(), "[]");
        let _ = std::fs::remove_file(&ok);
        assert!(write(dir.join("x.exe").to_str().unwrap(), "x").is_err());
        assert!(write(dir.join("noext").to_str().unwrap(), "x").is_err());
    }
}
