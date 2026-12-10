type PickerMessages = {
  discover: string; mods: string; shaders: string; packs: string; find: string;
  compatible: string; selectedCount: string; search: string; searchModrinth: string;
  sort: string; relevance: string; downloadsSort: string; nameSort: string;
  selectedProjects: string; remove: string; results: string; sortedHere: string;
  searching: string; retry: string; noResults: string; selected: string;
  spotlight: string; downloads: string; chosenFile: string; add: string;
  selectedRemove: string; chooseProject: string; searchFailed: string;
  author: string; license: string; unavailable: string; projectLink: string; openFailed: string;
};

const messages: Record<LauncherLocale, PickerMessages> = {
  en: {
    discover: "Discover · Modrinth", mods: "mods", shaders: "shaders", packs: "resource packs", find: "Find your",
    compatible: "Compatible results", selectedCount: "selected for your instance", search: "Search", searchModrinth: "Search Modrinth",
    sort: "Sort current results", relevance: "Relevance", downloadsSort: "Most downloads", nameSort: "Name A–Z",
    selectedProjects: "Selected projects", remove: "Remove", results: "Results", sortedHere: "Up to 24 · sorted here",
    searching: "Searching Modrinth…", retry: "Search again to retry.", noResults: "No compatible projects found. Try another search.", selected: "Selected",
    spotlight: "Project spotlight", downloads: "downloads", chosenFile: "A compatible file is chosen when you create the instance.", add: "Add to instance",
    selectedRemove: "Selected · Remove", chooseProject: "Choose a project to see its details.", searchFailed: "Could not search Modrinth.",
    author: "Author", license: "License", unavailable: "Unavailable", projectLink: "View on Modrinth", openFailed: "Could not open the project page.",
  },
  es: {
    discover: "Explorar · Modrinth", mods: "mods", shaders: "sombreadores", packs: "paquetes de recursos", find: "Encuentra",
    compatible: "Resultados compatibles", selectedCount: "seleccionados para tu instancia", search: "Buscar", searchModrinth: "Buscar en Modrinth",
    sort: "Ordenar resultados actuales", relevance: "Relevancia", downloadsSort: "Más descargas", nameSort: "Nombre A–Z",
    selectedProjects: "Proyectos seleccionados", remove: "Quitar", results: "Resultados", sortedHere: "Hasta 24 · ordenados aquí",
    searching: "Buscando en Modrinth…", retry: "Busca de nuevo para reintentar.", noResults: "No hay proyectos compatibles. Prueba otra búsqueda.", selected: "Seleccionado",
    spotlight: "Proyecto destacado", downloads: "descargas", chosenFile: "Se elegirá un archivo compatible al crear la instancia.", add: "Añadir a la instancia",
    selectedRemove: "Seleccionado · Quitar", chooseProject: "Elige un proyecto para ver los detalles.", searchFailed: "No se pudo buscar en Modrinth.",
    author: "Autor", license: "Licencia", unavailable: "No disponible", projectLink: "Ver en Modrinth", openFailed: "No se pudo abrir la página del proyecto.",
  },
  ja: {
    discover: "探す · Modrinth", mods: "Mod", shaders: "シェーダー", packs: "リソースパック", find: "探す：",
    compatible: "対応する検索結果", selectedCount: "件をインスタンスに選択", search: "検索", searchModrinth: "Modrinthを検索",
    sort: "現在の検索結果を並べ替え", relevance: "関連度", downloadsSort: "ダウンロード数順", nameSort: "名前順",
    selectedProjects: "選択したプロジェクト", remove: "削除", results: "検索結果", sortedHere: "最大24件 · ここで並べ替え",
    searching: "Modrinthを検索中…", retry: "もう一度検索してください。", noResults: "対応するプロジェクトがありません。別の検索語を試してください。", selected: "選択済み",
    spotlight: "プロジェクト詳細", downloads: "ダウンロード", chosenFile: "インスタンス作成時に対応ファイルを選択します。", add: "インスタンスに追加",
    selectedRemove: "選択済み · 削除", chooseProject: "プロジェクトを選択して詳細を表示します。", searchFailed: "Modrinthを検索できませんでした。",
    author: "作者", license: "ライセンス", unavailable: "不明", projectLink: "Modrinthで見る", openFailed: "プロジェクトページを開けませんでした。",
  },
  "zh-SG": {
    discover: "探索 · Modrinth", mods: "模组", shaders: "光影", packs: "资源包", find: "查找",
    compatible: "兼容的结果", selectedCount: "项已选择用于实例", search: "搜索", searchModrinth: "搜索 Modrinth",
    sort: "排序当前结果", relevance: "相关性", downloadsSort: "下载量最多", nameSort: "名称 A–Z",
    selectedProjects: "已选择的项目", remove: "移除", results: "搜索结果", sortedHere: "最多 24 项 · 在此排序",
    searching: "正在搜索 Modrinth…", retry: "请再次搜索以重试。", noResults: "没有找到兼容的项目。请尝试其他搜索词。", selected: "已选择",
    spotlight: "项目详情", downloads: "次下载", chosenFile: "创建实例时会选择兼容的文件。", add: "添加到实例",
    selectedRemove: "已选择 · 移除", chooseProject: "选择项目以查看详情。", searchFailed: "无法搜索 Modrinth。",
    author: "作者", license: "许可证", unavailable: "不可用", projectLink: "在 Modrinth 查看", openFailed: "无法打开项目页面。",
  },
  fr: {
    discover: "Découvrir · Modrinth", mods: "mods", shaders: "shaders", packs: "packs de ressources", find: "Rechercher des",
    compatible: "Résultats compatibles", selectedCount: "sélectionnés pour votre instance", search: "Rechercher", searchModrinth: "Rechercher sur Modrinth",
    sort: "Trier les résultats actuels", relevance: "Pertinence", downloadsSort: "Plus téléchargés", nameSort: "Nom A–Z",
    selectedProjects: "Projets sélectionnés", remove: "Retirer", results: "Résultats", sortedHere: "Jusqu'à 24 · triés ici",
    searching: "Recherche sur Modrinth…", retry: "Relancez la recherche pour réessayer.", noResults: "Aucun projet compatible. Essayez une autre recherche.", selected: "Sélectionné",
    spotlight: "Projet à la une", downloads: "téléchargements", chosenFile: "Un fichier compatible sera choisi lors de la création de l'instance.", add: "Ajouter à l'instance",
    selectedRemove: "Sélectionné · Retirer", chooseProject: "Choisissez un projet pour voir ses détails.", searchFailed: "Impossible de rechercher sur Modrinth.",
    author: "Auteur", license: "Licence", unavailable: "Indisponible", projectLink: "Voir sur Modrinth", openFailed: "Impossible d'ouvrir la page du projet.",
  },
  nl: {
    discover: "Ontdek · Modrinth", mods: "mods", shaders: "shaders", packs: "resourcepacks", find: "Zoek",
    compatible: "Compatibele resultaten", selectedCount: "geselecteerd voor je instantie", search: "Zoeken", searchModrinth: "Modrinth doorzoeken",
    sort: "Huidige resultaten sorteren", relevance: "Relevantie", downloadsSort: "Meeste downloads", nameSort: "Naam A–Z",
    selectedProjects: "Geselecteerde projecten", remove: "Verwijderen", results: "Resultaten", sortedHere: "Maximaal 24 · hier gesorteerd",
    searching: "Modrinth doorzoeken…", retry: "Zoek opnieuw om het nogmaals te proberen.", noResults: "Geen compatibele projecten gevonden. Probeer een andere zoekopdracht.", selected: "Geselecteerd",
    spotlight: "Project uitgelicht", downloads: "downloads", chosenFile: "Bij het maken van de instantie wordt een compatibel bestand gekozen.", add: "Aan instantie toevoegen",
    selectedRemove: "Geselecteerd · Verwijderen", chooseProject: "Kies een project om de details te bekijken.", searchFailed: "Modrinth doorzoeken is mislukt.",
    author: "Auteur", license: "Licentie", unavailable: "Niet beschikbaar", projectLink: "Bekijk op Modrinth", openFailed: "De projectpagina kon niet worden geopend.",
  },
};

export function getModrinthMessages(locale: LauncherLocale): PickerMessages {
  return messages[locale];
}
