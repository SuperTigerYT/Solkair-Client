type InstanceMessages = {
  quickSlot: string; create: string; close: string; name: string; optional: string; version: string;
  loaderHelp: string; loader: string; loaderUnavailable: string; fabricVersion: string;
  vanillaQuestion: string; skipMods: string; chooseMods: string; compatibleMods: string;
  dependencies: string; cosmeticHelp: string; cosmeticType: string; packs: string; shaders: string;
  installWarning: string; back: string; next: string; working: string; retry: string; createButton: string;
  noFabric: string; fabricFailed: string; instanceFailed: string; savedBut: string; retryFolder: string;
  edit: string; chooseLoader: string; editHelp: string; editFailed: string; saving: string; saveChanges: string;
};

const messages: Record<LauncherLocale, InstanceMessages> = {
  en: {
    quickSlot: "Quick slot", create: "Create Minecraft instance", close: "Close instance setup", name: "Instance name", optional: "Optional", version: "Minecraft version",
    loaderHelp: "Choose a mod loader. Each instance has its own mods, resource packs, shaders and worlds.", loader: "Instance mod loader", loaderUnavailable: "Forge, NeoForge and Quilt launch support is not available yet.", fabricVersion: "Fabric loader version",
    vanillaQuestion: "Play vanilla without a mod loader or mods?", skipMods: "Yes, skip mods", chooseMods: "No, choose mods", compatibleMods: "Choose compatible Fabric mods for Minecraft", dependencies: "Some mods need additional dependencies.",
    cosmeticHelp: "Choose resource packs or shaders. Shaders require Fabric, Iris and Sodium; Iris and Sodium are installed when you select a shader pack. Enable packs in Minecraft.", cosmeticType: "Cosmetic type", packs: "Resource packs", shaders: "Shader packs",
    installWarning: "Some content may already be installed. Retry installation or open the instance folder to make changes.", back: "Back", next: "Next", working: "Working…", retry: "Retry installation", createButton: "Create instance",
    noFabric: "No stable Fabric loader is available for", fabricFailed: "Could not load Fabric versions.", instanceFailed: "Could not create the instance.", savedBut: "Instance saved, but installation failed:", retryFolder: "Retry or open the instance folder.",
    edit: "Edit instance", chooseLoader: "Choose a loader version", editHelp: "Your files and worlds stay in place. Changing the version or loader may make existing mods incompatible.", editFailed: "Could not update the instance.", saving: "Saving…", saveChanges: "Save changes",
  },
  es: {
    quickSlot: "Espacio rápido", create: "Crear instancia de Minecraft", close: "Cerrar configuración", name: "Nombre de la instancia", optional: "Opcional", version: "Versión de Minecraft",
    loaderHelp: "Elige un cargador de mods. Cada instancia tiene sus propios mods, recursos, sombreadores y mundos.", loader: "Cargador de mods", loaderUnavailable: "El inicio con Forge, NeoForge y Quilt aún no está disponible.", fabricVersion: "Versión del cargador Fabric",
    vanillaQuestion: "¿Jugar vanilla sin cargador ni mods?", skipMods: "Sí, omitir mods", chooseMods: "No, elegir mods", compatibleMods: "Elige mods Fabric compatibles con Minecraft", dependencies: "Algunos mods necesitan dependencias adicionales.",
    cosmeticHelp: "Elige paquetes de recursos o sombreadores. Los sombreadores requieren Fabric, Iris y Sodium; Iris y Sodium se instalan al elegir un paquete. Activa los paquetes en Minecraft.", cosmeticType: "Tipo de contenido", packs: "Paquetes de recursos", shaders: "Paquetes de sombreadores",
    installWarning: "Es posible que ya haya contenido instalado. Reintenta o abre la carpeta de la instancia para hacer cambios.", back: "Atrás", next: "Siguiente", working: "Procesando…", retry: "Reintentar instalación", createButton: "Crear instancia",
    noFabric: "No hay un cargador Fabric estable disponible para", fabricFailed: "No se pudieron cargar las versiones de Fabric.", instanceFailed: "No se pudo crear la instancia.", savedBut: "Instancia guardada, pero falló la instalación:", retryFolder: "Reintenta o abre la carpeta de la instancia.",
    edit: "Editar instancia", chooseLoader: "Elige una versión del cargador", editHelp: "Tus archivos y mundos se conservan. Cambiar la versión o el cargador puede hacer que los mods sean incompatibles.", editFailed: "No se pudo actualizar la instancia.", saving: "Guardando…", saveChanges: "Guardar cambios",
  },
  ja: {
    quickSlot: "クイックスロット", create: "Minecraftインスタンスを作成", close: "インスタンス設定を閉じる", name: "インスタンス名", optional: "任意", version: "Minecraftバージョン",
    loaderHelp: "Modローダーを選択します。各インスタンスには独自のMod、リソースパック、シェーダー、ワールドがあります。", loader: "Modローダー", loaderUnavailable: "Forge、NeoForge、Quiltでの起動はまだ利用できません。", fabricVersion: "Fabricローダーのバージョン",
    vanillaQuestion: "ModローダーやModなしのバニラでプレイしますか？", skipMods: "はい、Modを省略", chooseMods: "いいえ、Modを選択", compatibleMods: "対応するFabric Modを選択：Minecraft", dependencies: "追加の依存関係が必要なModもあります。",
    cosmeticHelp: "リソースパックまたはシェーダーを選択します。シェーダーにはFabric、Iris、Sodiumが必要です。パックの選択時にIrisとSodiumをインストールします。Minecraft内でパックを有効にしてください。", cosmeticType: "パックの種類", packs: "リソースパック", shaders: "シェーダーパック",
    installWarning: "一部のコンテンツは既にインストール済みの可能性があります。再試行するか、インスタンスフォルダーで変更してください。", back: "戻る", next: "次へ", working: "処理中…", retry: "インストールを再試行", createButton: "インスタンスを作成",
    noFabric: "安定したFabricローダーがありません：", fabricFailed: "Fabricのバージョンを読み込めませんでした。", instanceFailed: "インスタンスを作成できませんでした。", savedBut: "インスタンスは保存されましたが、インストールに失敗しました：", retryFolder: "再試行するかインスタンスフォルダーを開いてください。",
    edit: "インスタンスを編集", chooseLoader: "ローダーのバージョンを選択", editHelp: "ファイルとワールドは保持されます。バージョンやローダーの変更により既存のModが動作しなくなる場合があります。", editFailed: "インスタンスを更新できませんでした。", saving: "保存中…", saveChanges: "変更を保存",
  },
  "zh-SG": {
    quickSlot: "快速栏位", create: "创建 Minecraft 实例", close: "关闭实例设置", name: "实例名称", optional: "可选", version: "Minecraft 版本",
    loaderHelp: "选择模组加载器。每个实例都有独立的模组、资源包、光影和世界。", loader: "实例模组加载器", loaderUnavailable: "暂不支持使用 Forge、NeoForge 和 Quilt 启动。", fabricVersion: "Fabric 加载器版本",
    vanillaQuestion: "不使用加载器和模组，游玩原版游戏？", skipMods: "是，跳过模组", chooseMods: "否，选择模组", compatibleMods: "选择兼容的 Fabric 模组，Minecraft", dependencies: "部分模组需要额外依赖。",
    cosmeticHelp: "选择资源包或光影。光影需要 Fabric、Iris 和 Sodium；选择光影包时会安装 Iris 和 Sodium。请在 Minecraft 中启用资源包。", cosmeticType: "内容类型", packs: "资源包", shaders: "光影包",
    installWarning: "部分内容可能已经安装。请重试安装，或打开实例文件夹进行更改。", back: "返回", next: "下一步", working: "处理中…", retry: "重试安装", createButton: "创建实例",
    noFabric: "没有可用的稳定 Fabric 加载器：", fabricFailed: "无法加载 Fabric 版本。", instanceFailed: "无法创建实例。", savedBut: "实例已保存，但安装失败：", retryFolder: "请重试或打开实例文件夹。",
    edit: "编辑实例", chooseLoader: "选择加载器版本", editHelp: "文件和世界会保留。更改版本或加载器可能导致现有模组不兼容。", editFailed: "无法更新实例。", saving: "正在保存…", saveChanges: "保存更改",
  },
  fr: {
    quickSlot: "Emplacement rapide", create: "Créer une instance Minecraft", close: "Fermer la configuration", name: "Nom de l'instance", optional: "Facultatif", version: "Version Minecraft",
    loaderHelp: "Choisissez un chargeur de mods. Chaque instance possède ses propres mods, packs, shaders et mondes.", loader: "Chargeur de mods", loaderUnavailable: "Le lancement avec Forge, NeoForge et Quilt n'est pas encore disponible.", fabricVersion: "Version du chargeur Fabric",
    vanillaQuestion: "Jouer en vanilla sans chargeur ni mods ?", skipMods: "Oui, ignorer les mods", chooseMods: "Non, choisir des mods", compatibleMods: "Choisissez des mods Fabric compatibles avec Minecraft", dependencies: "Certains mods nécessitent des dépendances supplémentaires.",
    cosmeticHelp: "Choisissez des packs de ressources ou des shaders. Les shaders nécessitent Fabric, Iris et Sodium ; Iris et Sodium sont installés avec un pack de shaders. Activez les packs dans Minecraft.", cosmeticType: "Type de contenu", packs: "Packs de ressources", shaders: "Packs de shaders",
    installWarning: "Certains contenus sont peut-être déjà installés. Réessayez ou ouvrez le dossier de l'instance pour les modifier.", back: "Retour", next: "Suivant", working: "Traitement…", retry: "Réessayer l'installation", createButton: "Créer l'instance",
    noFabric: "Aucun chargeur Fabric stable disponible pour", fabricFailed: "Impossible de charger les versions Fabric.", instanceFailed: "Impossible de créer l'instance.", savedBut: "Instance enregistrée, mais l'installation a échoué :", retryFolder: "Réessayez ou ouvrez le dossier de l'instance.",
    edit: "Modifier l'instance", chooseLoader: "Choisir une version du chargeur", editHelp: "Vos fichiers et mondes sont conservés. Changer de version ou de chargeur peut rendre les mods incompatibles.", editFailed: "Impossible de modifier l'instance.", saving: "Enregistrement…", saveChanges: "Enregistrer les modifications",
  },
  nl: {
    quickSlot: "Snelslot", create: "Minecraft-instantie maken", close: "Instantie-instelling sluiten", name: "Instantienaam", optional: "Optioneel", version: "Minecraft-versie",
    loaderHelp: "Kies een modloader. Elke instantie heeft eigen mods, resourcepacks, shaders en werelden.", loader: "Modloader", loaderUnavailable: "Starten met Forge, NeoForge en Quilt wordt nog niet ondersteund.", fabricVersion: "Fabric-loaderversie",
    vanillaQuestion: "Vanilla spelen zonder modloader of mods?", skipMods: "Ja, mods overslaan", chooseMods: "Nee, mods kiezen", compatibleMods: "Kies compatibele Fabric-mods voor Minecraft", dependencies: "Sommige mods hebben extra afhankelijkheden nodig.",
    cosmeticHelp: "Kies resourcepacks of shaders. Shaders vereisen Fabric, Iris en Sodium; Iris en Sodium worden met een shaderpack geïnstalleerd. Schakel packs in Minecraft in.", cosmeticType: "Type inhoud", packs: "Resourcepacks", shaders: "Shaderpacks",
    installWarning: "Sommige inhoud is mogelijk al geïnstalleerd. Probeer opnieuw of open de instantiemap om wijzigingen aan te brengen.", back: "Terug", next: "Volgende", working: "Bezig…", retry: "Installatie opnieuw proberen", createButton: "Instantie maken",
    noFabric: "Geen stabiele Fabric-loader beschikbaar voor", fabricFailed: "Fabric-versies konden niet worden geladen.", instanceFailed: "De instantie kon niet worden gemaakt.", savedBut: "Instantie opgeslagen, maar installatie mislukt:", retryFolder: "Probeer opnieuw of open de instantiemap.",
    edit: "Instantie bewerken", chooseLoader: "Kies een loaderversie", editHelp: "Je bestanden en werelden blijven behouden. Een andere versie of loader kan bestaande mods onverenigbaar maken.", editFailed: "De instantie kon niet worden bijgewerkt.", saving: "Opslaan…", saveChanges: "Wijzigingen opslaan",
  },
};

export function getInstanceMessages(locale: LauncherLocale): InstanceMessages {
  return messages[locale];
}
