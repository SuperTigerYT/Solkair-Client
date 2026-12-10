type ProgressMessages = {
  assets: string; copyAssets: string; natives: string; libraries: string;
  downloading: (file: string) => string; complete: string;
};

const messages: Record<LauncherLocale, ProgressMessages> = {
  en: { assets: "Downloading assets", copyAssets: "Copying assets", natives: "Preparing native libraries", libraries: "Preparing libraries", downloading: file => `Downloading ${file}`, complete: "Installation complete" },
  es: { assets: "Descargando recursos", copyAssets: "Copiando recursos", natives: "Preparando bibliotecas nativas", libraries: "Preparando bibliotecas", downloading: file => `Descargando ${file}`, complete: "Instalación completada" },
  ja: { assets: "アセットをダウンロード中", copyAssets: "アセットをコピー中", natives: "ネイティブライブラリを準備中", libraries: "ライブラリを準備中", downloading: file => `${file}をダウンロード中`, complete: "インストール完了" },
  "zh-SG": { assets: "正在下载资源", copyAssets: "正在复制资源", natives: "正在准备本机库", libraries: "正在准备库", downloading: file => `正在下载 ${file}`, complete: "安装完成" },
  fr: { assets: "Téléchargement des ressources", copyAssets: "Copie des ressources", natives: "Préparation des bibliothèques natives", libraries: "Préparation des bibliothèques", downloading: file => `Téléchargement de ${file}`, complete: "Installation terminée" },
  nl: { assets: "Assets downloaden", copyAssets: "Assets kopiëren", natives: "Native bibliotheken voorbereiden", libraries: "Bibliotheken voorbereiden", downloading: file => `${file} downloaden`, complete: "Installatie voltooid" },
};

export function getGameProgressLabel(locale: LauncherLocale, stage: string): string {
  const text = messages[locale];
  switch (stage) {
    case "assets": return text.assets;
    case "assets-copy": return text.copyAssets;
    case "natives": return text.natives;
    case "classes":
    case "classes-custom":
    case "classes-maven-custom": return text.libraries;
    default: return stage;
  }
}

export function getContentProgressLabel(locale: LauncherLocale, stage: string): string {
  const text = messages[locale];
  if (stage === "Installation complete") return text.complete;
  if (stage.startsWith("Downloading ")) return text.downloading(stage.slice("Downloading ".length));
  return stage;
}
