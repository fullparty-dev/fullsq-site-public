export default function TestFooter() {
  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">フッターコンポーネントのテスト</h1>
      <p className="mb-4">このページはフッターコンポーネントの動作を確認するためのテストページです。</p>
      
      <div className="space-y-4">
        <div className="p-4 bg-blue-100 rounded">
          <h2 className="font-semibold">機能</h2>
          <ul className="list-disc list-inside mt-2">
            <li>5つのタブ（ホーム、検索、プロフィール、ショップ、メッセージ）</li>
            <li>アクティブなタブは色が変わります</li>
            <li>タップでタブを切り替えできます</li>
            <li>画面下部に固定表示されます</li>
          </ul>
        </div>
        
        <div className="p-4 bg-green-100 rounded">
          <h2 className="font-semibold">テスト方法</h2>
          <p>画面下部のフッターの各アイコンをタップして、色の変化を確認してください。</p>
        </div>
      </div>
      
      {/* スクロールテスト用のコンテンツ */}
      <div className="mt-8 space-y-4">
        {Array.from({ length: 20 }, (_, i) => (
          <div key={i} className="p-4 bg-gray-100 rounded">
            <h3 className="font-semibold">セクション {i + 1}</h3>
            <p>これはスクロールテスト用のコンテンツです。フッターが画面下部に固定されていることを確認してください。</p>
          </div>
        ))}
      </div>
    </div>
  )
} 