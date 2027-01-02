import { Link } from 'react-router-dom'
import Nav from '../components/Nav'
import Footer from '../components/Footer'
import SEOHead from '../components/SEOHead'

const UPDATED_AT = '2027-01-02'

function Section({ id, title, children }) {
  return (
    <section id={id} className="mb-10 scroll-mt-24">
      <h2 className="text-base font-bold text-gray-900 mb-3">{title}</h2>
      <div className="text-sm text-gray-600 leading-7 space-y-3">{children}</div>
    </section>
  )
}

const COLLECTED = [
  {
    source: 'Email 訂閱',
    data: 'Email、是否完成確認、訂閱時間',
    purpose: '寄送確認信與新文章通知',
    keep: '直到你取消訂閱，或請我刪除',
  },
  {
    source: 'FAQ 聯絡表單',
    data: '姓名、Email、問題類別、訊息內容、LINE ID（選填）',
    purpose: '回覆你這次的諮詢，不轉作其他用途',
    keep: '回覆後 1 年內刪除',
  },
  {
    source: '瀏覽器推播通知',
    data: '瀏覽器產生的推播端點與金鑰（不含姓名或 Email）',
    purpose: '有新文章時送出推播',
    keep: '直到你關閉通知，或端點失效',
  },
  {
    source: 'Google Analytics 4',
    data: '瀏覽的頁面、停留與閱讀行為、裝置與瀏覽器類型、大略地區（透過 Cookie）',
    purpose: '了解哪些文章有幫助、改善網站內容',
    keep: '依 Google Analytics 的保留設定，最長 14 個月',
  },
  {
    source: 'Cloudflare',
    data: 'IP 位址、請求時間與路徑等連線紀錄',
    purpose: '網站運作、防止濫用（例如限制短時間大量送出訂閱）',
    keep: '依 Cloudflare 的服務設定',
  },
]

export default function Privacy() {
  return (
    <>
      <SEOHead
        title="隱私權政策"
        description="QA Lens 會收集哪些資料、用在哪裡、保存多久，以及你可以怎麼查詢或刪除自己的資料。"
        canonical="/privacy"
      />
      <Nav />
      <main className="max-w-3xl mx-auto px-4 md:px-12 py-16">
        <p className="text-xs font-medium text-gray-500 uppercase tracking-widest mb-2">Privacy</p>
        <h1 className="text-2xl font-bold text-gray-900 mb-3">隱私權政策</h1>
        <p className="text-xs text-gray-400 mb-10">最後更新：{UPDATED_AT}</p>

        <Section id="who" title="誰在收集資料">
          <p>
            QA Lens（qa-lens.com）是 Jimmy Hong 個人經營的技術部落格，沒有公司或團隊在背後處理你的資料。這份政策說明網站收集哪些資料、用在哪裡、保存多久，以及你可以怎麼查詢或刪除。
          </p>
          <p>網站不放廣告，也不會出售、出租或交換你的個人資料。</p>
        </Section>

        <Section id="collected" title="收集哪些資料">
          <p>只有你主動填寫表單或開啟通知時，網站才會收到可以識別你的資料。單純閱讀文章，不需要提供任何個人資料。</p>
          <dl className="md:hidden space-y-4">
            {COLLECTED.map(row => (
              <div key={row.source} className="border border-gray-100 rounded-lg p-4">
                <dt className="font-medium text-gray-800 mb-2">{row.source}</dt>
                <dd className="text-xs leading-6"><span className="text-gray-400">資料：</span>{row.data}</dd>
                <dd className="text-xs leading-6"><span className="text-gray-400">用途：</span>{row.purpose}</dd>
                <dd className="text-xs leading-6"><span className="text-gray-400">保存：</span>{row.keep}</dd>
              </div>
            ))}
          </dl>
          <div className="hidden md:block">
            <table className="w-full text-xs border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-left text-gray-500">
                  <th className="py-2 pr-3 font-medium">來源</th>
                  <th className="py-2 pr-3 font-medium">資料</th>
                  <th className="py-2 pr-3 font-medium">用途</th>
                  <th className="py-2 font-medium">保存期間</th>
                </tr>
              </thead>
              <tbody>
                {COLLECTED.map(row => (
                  <tr key={row.source} className="border-b border-gray-100 align-top">
                    <td className="py-2.5 pr-3 font-medium text-gray-700 whitespace-nowrap">{row.source}</td>
                    <td className="py-2.5 pr-3">{row.data}</td>
                    <td className="py-2.5 pr-3">{row.purpose}</td>
                    <td className="py-2.5">{row.keep}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Section>

        <Section id="local" title="只存在你瀏覽器裡的資料">
          <p>
            字級大小、深色模式、收藏的文章、閱讀紀錄與已讀通知，都存在你自己瀏覽器的 localStorage，不會傳到網站伺服器。清除瀏覽器的網站資料就會一併刪除。
          </p>
        </Section>

        <Section id="third-party" title="協助運作的第三方服務">
          <p>網站使用以下服務處理資料。這些服務的主機可能位於台灣以外的地區，資料會依各服務的隱私權政策處理：</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>Supabase：存放訂閱者、聯絡表單與推播訂閱資料</li>
            <li>Resend：寄送確認信與新文章通知</li>
            <li>Cloudflare：網站主機、網路傳輸與防濫用</li>
            <li>Google Analytics：網站流量統計</li>
          </ul>
          <p>
            文章中若嵌入 YouTube 影片，或你點了分享到 X 等社群的按鈕，該服務可能依它自己的政策收集資料。
          </p>
        </Section>

        <Section id="cookies" title="Cookie 與流量統計">
          <p>
            Google Analytics 會在你的瀏覽器設定 Cookie，用來區分不同訪客與工作階段。不想被統計的話，可以在瀏覽器封鎖 Cookie，或安裝 Google 提供的<a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noopener noreferrer" className="underline hover:text-gray-900">
              Google Analytics 停用外掛程式
            </a>，不影響閱讀文章。
          </p>
        </Section>

        <Section id="rights" title="你的權利">
          <p>依台灣《個人資料保護法》，你可以針對自己的個人資料：</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>查詢、請求閱覽或製給複製本</li>
            <li>請求補充或更正</li>
            <li>請求停止蒐集、處理或利用</li>
            <li>請求刪除</li>
          </ul>
          <p>
            取消 Email 訂閱：點任何一封通知信底部的「取消訂閱」。關閉推播：點網站導覽列的通知鈴鐺，或在瀏覽器設定中移除本站的通知權限。
          </p>
          <p>
            其他請求請透過 <Link to="/faq" className="underline hover:text-gray-900">FAQ 聯絡表單</Link> 告訴我，並附上你訂閱或聯絡時用的 Email，方便確認是本人。
          </p>
        </Section>

        <Section id="optional" title="不提供資料會怎樣">
          <p>
            所有表單都是自願填寫。不訂閱就不會收到新文章通知；聯絡表單少了 Email，我就無法回覆你。不提供任何資料，仍然可以閱讀網站上所有公開文章。
          </p>
        </Section>

        <Section id="security" title="資料保護">
          <p>
            網站全程使用 HTTPS。訂閱與聯絡資料只有網站管理者可以讀取，管理後台需要登入並通過兩步驟驗證。訂閱採雙重確認：必須點確認信裡的連結才會開始收到通知，避免別人用你的 Email 訂閱。
          </p>
        </Section>

        <Section id="changes" title="政策更新">
          <p>網站收集的資料或使用方式有變動時，會更新這份政策，並修改上方的「最後更新」日期。</p>
        </Section>
      </main>
      <Footer />
    </>
  )
}
