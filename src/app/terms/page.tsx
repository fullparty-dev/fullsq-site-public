

export default function TermsPage() {
  return (
    <main className="max-w-screen-md mx-auto px-4 py-12 text-[var(--foreground)]">
      <h1 className="text-2xl font-bold mb-6">利用規約</h1>
      <p className="mb-4">
        この利用規約（以下、「本規約」といいます。）は、FullSq（以下、「本サービス」といいます。）の利用に関する条件を定めるものです。
        ユーザーの皆さまには、本規約に同意いただいたうえで、本サービスをご利用いただきます。
      </p>
      <h2 className="text-xl font-semibold mt-8 mb-2">第1条（適用）</h2>
      <p className="mb-4">
        本規約は、ユーザーと運営者との間の本サービスの利用に関わる一切の関係に適用されるものとします。
      </p>
      <h2 className="text-xl font-semibold mt-8 mb-2">第2条（禁止事項）</h2>
      <p className="mb-4">
        ユーザーは、以下の行為をしてはなりません：
        <ul className="list-disc list-inside mt-2">
          <li>法令または公序良俗に違反する行為</li>
          <li>他のユーザーまたは第三者に不利益や損害を与える行為</li>
          <li>本サービスの運営を妨害する行為</li>
        </ul>
      </p>
      <h2 className="text-xl font-semibold mt-8 mb-2">第3条（本サービスの提供の停止等）</h2>
      <p className="mb-4">
        本サービスは、以下のいずれかに該当する場合、ユーザーに事前に通知することなく本サービスの全部または一部の提供を停止または中断することがあります。
      </p>
      <ul className="list-disc list-inside mb-4">
        <li>システムの保守点検または更新を行う場合</li>
        <li>地震・火災・停電などの不可抗力により提供が困難となった場合</li>
      </ul>
      <p className="text-sm text-gray-400 mt-10">最終更新日：2025年8月1日</p>
    </main>
  );
}