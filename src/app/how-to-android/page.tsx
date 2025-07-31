

export default function HowToAndroidPage() {
  return (
    <main className="max-w-screen-md mx-auto px-4 py-12 text-[var(--foreground)]">
      <h1 className="text-2xl font-bold mb-6">Androidでのインストール方法</h1>
      <p className="mb-4">
        Androidでは、Chromeブラウザを使ってこのPWAをインストールできます。
      </p>
      <ol className="list-decimal list-inside space-y-2">
        <li>Chromeで <code>https://fullsq.gg</code> を開きます</li>
        <li>アドレスバーの右側にある「︙」メニューをタップ</li>
        <li>「アプリをインストール」または「ホーム画面に追加」を選択</li>
        <li>確認ダイアログで「インストール」をタップ</li>
      </ol>
      <p className="text-sm text-gray-400 mt-10">※表示されない場合はChrome最新版をご利用ください</p>
    </main>
  );
}