

export default function HowToIOSPage() {
  return (
    <main className="max-w-screen-md mx-auto px-4 py-12 text-[var(--foreground)]">
      <h1 className="text-2xl font-bold mb-6">iOSでのホーム追加方法</h1>
      <p className="mb-4">
        iPhoneのSafariを使って、FullSqをホーム画面に追加する方法は以下の通りです。
      </p>
      <ol className="list-decimal list-inside space-y-2">
        <li>Safariで <code>https://fullsq.gg</code> を開く</li>
        <li>画面下部の「共有」アイコンをタップ</li>
        <li>メニューから「ホーム画面に追加」を選択</li>
        <li>表示された画面で「追加」をタップ</li>
      </ol>
      <p className="text-sm text-gray-400 mt-10">※Chromeなど他のブラウザではホーム追加できません</p>
    </main>
  );
}