import { ArrowRight, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';

interface AuthGateViewProps {
  onSignInGoogle: () => void;
  onEnterLocalDemo: () => void;
  signingIn: boolean;
  errorMessage: string | null;
}

const PREVIEW_ROWS = [
  { code: 'ST-CL-01', title: 'Sổ tay Chất lượng & Năng lực Phòng thử nghiệm', std: 'ISO 9001:2015', rev: 'Rev.03', status: 'Hiệu lực' },
  { code: 'QT-CL-01', title: 'Quy trình kiểm soát thông tin dạng văn bản', std: 'ISO 9001:2015', rev: 'Rev.04', status: 'Hiệu lực' },
  { code: 'QT-MT-01', title: 'Nhận diện khía cạnh môi trường & chất thải', std: 'ISO 14001:2015', rev: 'Rev.01', status: 'Chờ duyệt' },
  { code: 'QT-TN-01', title: 'Xác nhận giá trị sử dụng phương pháp thử', std: 'ISO/IEC 17025:2017', rev: 'Rev.01', status: 'Hiệu lực' },
  { code: 'HD-HC-02', title: 'Ước lượng độ không đảm bảo đo hiệu chuẩn', std: 'ISO/IEC 17025:2017', rev: 'Rev.00', status: 'Chờ duyệt' },
];

export function AuthGateView({
  onSignInGoogle,
  onEnterLocalDemo,
  signingIn,
  errorMessage,
}: AuthGateViewProps) {
  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="w-full max-w-6xl mx-auto px-6 py-6 flex items-center justify-between gap-8">
        <span className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          HồSơ ISO
        </span>
        <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
          Điều khoản 7.5 · Thông tin dạng văn bản
        </span>
      </header>

      <main className="flex-1 flex items-center justify-center px-6 py-8">
        <div className="w-full max-w-6xl grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5">
            <p className="text-xs font-medium text-blue-700 mb-3">
              ISO 9001 · ISO 14001 · ISO/IEC 17025
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 leading-[1.15] text-balance mb-5">
              Kiểm soát tài liệu và hồ sơ ISO tập trung, minh bạch.
            </h1>
            <p className="text-[15px] text-slate-600 leading-relaxed mb-8">
              Quản lý danh mục tài liệu tổng, luồng phê duyệt phiên bản sửa đổi, lịch rà soát định kỳ, thời hạn lưu trữ hồ sơ và nhật ký kiểm soát sẵn sàng cho mọi kỳ đánh giá.
            </p>

            <div className="flex flex-col gap-3 max-w-sm mb-6">
              <button
                type="button"
                onClick={onSignInGoogle}
                disabled={signingIn}
                className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 transition-colors disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                {signingIn ? 'Đang kết nối...' : 'Đăng nhập với Google'}
              </button>

              <button
                type="button"
                onClick={onEnterLocalDemo}
                className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-slate-800 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-400 transition-colors cursor-pointer whitespace-nowrap"
              >
                Dùng thử không cần đăng nhập
                <ArrowRight className="w-4 h-4 shrink-0" />
              </button>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mb-6 p-3.5 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700 leading-relaxed"
              >
                {errorMessage}
              </div>
            )}

            <div className="pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                <span>Đồng bộ dữ liệu đám mây bảo mật theo từng tài khoản doanh nghiệp.</span>
              </div>
              <div className="flex items-start gap-2.5">
                <FileCheck2 className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
                <span>Nhật ký phê duyệt, thu hồi và lịch sử phiên bản không thể chỉnh sửa.</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-4 bg-slate-50/70">
                <div>
                  <h2 className="text-sm font-semibold text-slate-900">
                    Danh mục Tài liệu Tổng (DM-TL)
                  </h2>
                  <p className="text-xs text-slate-500">
                    Minh họa bảng kiểm soát hiệu lực và phiên bản
                  </p>
                </div>
                <span className="font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                  5 / 8 mục tiêu biểu
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs font-medium text-slate-500 bg-white">
                      <th className="py-2.5 pl-5 pr-3 whitespace-nowrap">Mã TL</th>
                      <th className="py-2.5 px-3">Tên tài liệu</th>
                      <th className="py-2.5 px-3 whitespace-nowrap">Phiên bản</th>
                      <th className="py-2.5 pl-3 pr-5 whitespace-nowrap">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {PREVIEW_ROWS.map((row) => (
                      <tr key={row.code} className="hover:bg-slate-50/60">
                        <td className="py-3 pl-5 pr-3 font-mono text-xs font-medium text-slate-800 whitespace-nowrap tabular-nums">
                          {row.code}
                        </td>
                        <td className="py-3 px-3">
                          <div className="text-slate-900 font-medium text-[13px] leading-snug">
                            {row.title}
                          </div>
                          <div className="text-xs text-slate-500">{row.std}</div>
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                          {row.rev}
                        </td>
                        <td className="py-3 pl-3 pr-5 text-xs font-medium whitespace-nowrap">
                          <span className={row.status === 'Hiệu lực' ? 'text-emerald-700' : 'text-amber-700'}>
                            {row.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="px-5 py-3 border-t border-slate-200 bg-slate-50/60 flex items-center justify-between text-xs text-slate-500">
                <span>Hỗ trợ xuất CSV &amp; biểu mẫu kiểm soát in ấn</span>
                <span className="font-mono tabular-nums">Rev.00 → Rev.N</span>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
