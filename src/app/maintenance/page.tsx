export default function MaintenancePage() {
  return (
    <div className="min-h-screen bg-background">
      <main className="px-4 py-8">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-2xl font-bold text-foreground mb-8">メンテナンス中</h1>
          <div className="text-muted-foreground">
            現在、システムメンテナンスを実施しております。<br />
            ご迷惑をおかけして申し訳ございません。
          </div>
        </div>
      </main>
    </div>
  );
}
