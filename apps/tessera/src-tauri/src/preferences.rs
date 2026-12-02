//! 界面偏好：风格、主题、外观与材质。保存在系统的应用配置目录里的 preferences.json，
//! 下次打开应用时恢复。只接受 TesseraUI 认识的取值，文件损坏或缺项时回到默认值。

use serde::{Deserialize, Serialize};
use std::fs;
use std::io;
use std::path::Path;

pub const FILE: &str = "preferences.json";

#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
#[serde(default, rename_all = "camelCase")]
pub struct Preferences {
    /// 风格：tessera（默认）、liquid 或 fusion。
    pub design: String,
    /// 主题：system（跟随系统）、light 或 dark。
    pub theme: String,
    /// 外观：tile、round 或 flow；None 表示用风格的默认外观。
    pub shape: Option<String>,
    /// 材质：solid、glass 或 liquid-glass；None 表示用风格的默认材质。
    pub material: Option<String>,
}

impl Default for Preferences {
    fn default() -> Self {
        Self { design: "tessera".into(), theme: "system".into(), shape: None, material: None }
    }
}

const DESIGNS: &[&str] = &["tessera", "liquid", "fusion"];
const THEMES: &[&str] = &["system", "light", "dark"];
const SHAPES: &[&str] = &["tile", "round", "flow"];
const MATERIALS: &[&str] = &["solid", "glass", "liquid-glass"];

impl Preferences {
    /// 把不认识的取值换回默认值，而不是把它们交给界面。
    pub fn sanitized(self) -> Self {
        let fallback = Self::default();
        let pick = |value: String, allowed: &[&str], default: String| if allowed.contains(&value.as_str()) { value } else { default };
        let keep = |value: Option<String>, allowed: &[&str]| value.filter(|v| allowed.contains(&v.as_str()));
        Self {
            design: pick(self.design, DESIGNS, fallback.design),
            theme: pick(self.theme, THEMES, fallback.theme),
            shape: keep(self.shape, SHAPES),
            material: keep(self.material, MATERIALS),
        }
    }
}

/// 读取偏好。文件不存在或内容无法解析时返回默认值。
pub fn read(path: &Path) -> Preferences {
    fs::read_to_string(path)
        .ok()
        .and_then(|text| serde_json::from_str::<Preferences>(&text).ok())
        .unwrap_or_default()
        .sanitized()
}

/// 写入偏好，必要时创建目录。先写临时文件再改名，写到一半退出也不会留下损坏的文件。
pub fn write(path: &Path, preferences: &Preferences) -> io::Result<Preferences> {
    let clean = preferences.clone().sanitized();
    if let Some(dir) = path.parent() {
        fs::create_dir_all(dir)?;
    }
    let text = serde_json::to_string_pretty(&clean).map_err(io::Error::other)?;
    let partial = path.with_extension("json.partial");
    fs::write(&partial, text)?;
    fs::rename(&partial, path)?;
    Ok(clean)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn temp(name: &str) -> std::path::PathBuf {
        let dir = std::env::temp_dir().join(format!("tesseraui-app-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        dir.join(FILE)
    }

    #[test]
    fn missing_file_gives_defaults() {
        assert_eq!(read(&temp("missing")), Preferences::default());
    }

    #[test]
    fn round_trips_and_creates_the_directory() {
        let path = temp("round-trip");
        let saved = Preferences { design: "fusion".into(), theme: "dark".into(), shape: Some("flow".into()), material: Some("liquid-glass".into()) };
        assert_eq!(write(&path, &saved).unwrap(), saved);
        assert_eq!(read(&path), saved);
    }

    #[test]
    fn unknown_values_fall_back() {
        let path = temp("unknown");
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        fs::write(&path, r#"{"design":"neon","theme":"dark","shape":"blob","material":"glass"}"#).unwrap();
        let read = read(&path);
        assert_eq!(read.design, "tessera");
        assert_eq!(read.theme, "dark");
        assert_eq!(read.shape, None);
        assert_eq!(read.material.as_deref(), Some("glass"));
    }

    #[test]
    fn corrupt_file_gives_defaults() {
        let path = temp("corrupt");
        fs::create_dir_all(path.parent().unwrap()).unwrap();
        fs::write(&path, "{ not json").unwrap();
        assert_eq!(read(&path), Preferences::default());
    }
}
