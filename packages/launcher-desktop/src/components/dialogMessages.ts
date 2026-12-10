type DialogMessages = {
  phoneSignIn: string; scanCode: string; deviceCode: string; expiresAt: string; minecraftOutput: string;
};

const messages: Record<LauncherLocale, DialogMessages> = {
  en: { phoneSignIn: "Sign in with your phone", scanCode: "Scan this QR code or open the Microsoft verification page and enter the code below.", deviceCode: "Microsoft device code", expiresAt: "Code expires at", minecraftOutput: "Minecraft output" },
  es: { phoneSignIn: "Inicia sesión con tu teléfono", scanCode: "Escanea este código QR o abre la página de verificación de Microsoft e introduce el código.", deviceCode: "Código de dispositivo Microsoft", expiresAt: "El código caduca a las", minecraftOutput: "Salida de Minecraft" },
  ja: { phoneSignIn: "スマートフォンでサインイン", scanCode: "このQRコードを読み取るか、Microsoftの確認ページを開いて下のコードを入力してください。", deviceCode: "Microsoftデバイスコード", expiresAt: "コードの有効期限", minecraftOutput: "Minecraftの出力" },
  "zh-SG": { phoneSignIn: "使用手机登录", scanCode: "扫描此二维码，或打开 Microsoft 验证页面并输入以下代码。", deviceCode: "Microsoft 设备代码", expiresAt: "代码过期时间", minecraftOutput: "Minecraft 输出" },
  fr: { phoneSignIn: "Connectez-vous avec votre téléphone", scanCode: "Scannez ce code QR ou ouvrez la page de vérification Microsoft et saisissez le code ci-dessous.", deviceCode: "Code d'appareil Microsoft", expiresAt: "Le code expire à", minecraftOutput: "Sortie Minecraft" },
  nl: { phoneSignIn: "Aanmelden met je telefoon", scanCode: "Scan deze QR-code of open de Microsoft-verificatiepagina en voer de onderstaande code in.", deviceCode: "Microsoft-apparaatcode", expiresAt: "Code verloopt om", minecraftOutput: "Minecraft-uitvoer" },
};

export function getDialogMessages(locale: LauncherLocale): DialogMessages {
  return messages[locale];
}
