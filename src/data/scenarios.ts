// Walkthroughs played on the case study diagrams. They illustrate the technique; they are not recorded data.
import type { Lang } from '../lib/cv';

type Text = Record<Lang, string>;
export interface Step {
  /** Messages travelling at the same time, as [from, to] node ids joined by a wire (either direction). */
  moves?: [string, string][];
  /** Extra nodes to light up. */
  at?: string[];
  tone?: 'warn' | 'ok';
  text: Text;
}
export interface Scenario { title: Text; steps: Step[] }

export const scenarios: Record<string, Scenario[]> = {
  'payment-platform': [
    {
      title: { en: 'A partner sends the same payment twice', vi: 'Đối tác gửi trùng một giao dịch' },
      steps: [
        { moves: [['merchant', 'api']], text: { en: 'A partner sends a payment with an idempotency key.', vi: 'Đối tác gửi giao dịch kèm idempotency key.' } },
        { moves: [['api', 'cache']], text: { en: 'The key is new, so the API records it in Redis.', vi: 'Key này là mới, API ghi lại trong Redis.' } },
        { moves: [['api', 'db']], text: { en: 'The payment is stored under the same key, protected by a unique constraint.', vi: 'Giao dịch được lưu cùng key đó, có ràng buộc unique bảo vệ.' } },
        { at: ['merchant'], tone: 'warn', text: { en: 'The answer gets lost, so the partner tries again.', vi: 'Phản hồi bị thất lạc, đối tác gửi lại.' } },
        { moves: [['merchant', 'api'], ['api', 'cache']], tone: 'warn', text: { en: 'Redis already knows the key. Even without it, the database would refuse a second row.', vi: 'Redis đã có key này. Kể cả khi Redis không có, database cũng từ chối bản ghi thứ hai.' } },
        { moves: [['api', 'merchant']], tone: 'ok', text: { en: 'The partner gets the result of the first payment. Nothing is charged twice.', vi: 'Đối tác nhận kết quả của giao dịch đầu tiên. Không có khoản nào bị trừ hai lần.' } },
      ],
    },
    {
      title: { en: 'The bank does not answer in time', vi: 'Ngân hàng không phản hồi kịp' },
      steps: [
        { moves: [['worker', 'bank']], text: { en: 'The worker sends the payment to the bank.', vi: 'Worker gửi giao dịch tới ngân hàng.' } },
        { at: ['bank'], tone: 'warn', text: { en: 'No reply before the timeout. The bank may or may not have processed it.', vi: 'Hết thời gian chờ mà chưa có phản hồi. Ngân hàng có thể đã xử lý, cũng có thể chưa.' } },
        { at: ['worker'], text: { en: 'The payment is marked pending, not failed.', vi: 'Giao dịch được đánh dấu pending, không phải thất bại.' } },
        { moves: [['worker', 'bank']], text: { en: 'The worker asks the bank for the status of that payment.', vi: 'Worker truy vấn ngân hàng về trạng thái giao dịch đó.' } },
        { moves: [['bank', 'worker']], tone: 'ok', text: { en: 'The bank confirms, and the payment gets its final status.', vi: 'Ngân hàng xác nhận, giao dịch có trạng thái cuối cùng.' } },
      ],
    },
    {
      title: { en: 'A callback arrives', vi: 'Nhận callback' },
      steps: [
        { moves: [['merchant', 'api']], text: { en: 'A partner system calls back with an update.', vi: 'Hệ thống đối tác gọi lại để báo cập nhật.' } },
        { at: ['api'], text: { en: 'The API checks the signature before trusting the content.', vi: 'API kiểm tra chữ ký trước khi tin vào nội dung.' } },
        { moves: [['api', 'queue']], text: { en: 'The verified callback goes into RabbitMQ.', vi: 'Callback hợp lệ được đưa vào RabbitMQ.' } },
        { moves: [['api', 'merchant']], text: { en: 'The partner gets an answer without waiting for the processing.', vi: 'Đối tác nhận phản hồi mà không phải chờ xử lý xong.' } },
        { moves: [['queue', 'worker']], tone: 'ok', text: { en: 'A worker picks the job up and processes it.', vi: 'Worker lấy việc ra và xử lý.' } },
      ],
    },
    {
      title: { en: 'Reconciliation', vi: 'Đối soát' },
      steps: [
        { moves: [['bank', 'recon']], text: { en: 'The bank’s record of transactions comes in.', vi: 'Nhận dữ liệu giao dịch từ phía ngân hàng.' } },
        { moves: [['db', 'recon']], text: { en: 'Our own record is read for the same period.', vi: 'Đọc dữ liệu của hệ thống trong cùng kỳ.' } },
        { at: ['recon'], tone: 'warn', text: { en: 'One transaction does not match.', vi: 'Có một giao dịch không khớp.' } },
        { moves: [['recon', 'db']], tone: 'ok', text: { en: 'The difference is recorded so it can be resolved.', vi: 'Chênh lệch được ghi lại để xử lý.' } },
      ],
    },
  ],
  'collateral-management': [
    {
      title: { en: 'A report run', vi: 'Một lượt sinh báo cáo' },
      steps: [
        { moves: [['job', 'c1'], ['job', 'c2'], ['job', 'c3']], text: { en: 'The job splits the data into chunks and starts them side by side.', vi: 'Job chia dữ liệu thành các chunk và chạy song song.' } },
        { moves: [['c1', 'db'], ['c2', 'db'], ['c3', 'db']], text: { en: 'Each chunk saves its own result.', vi: 'Mỗi chunk tự lưu kết quả của mình.' } },
        { moves: [['db', 'report']], tone: 'ok', text: { en: 'A MyBatis query joins the results into the report.', vi: 'Query MyBatis tổng hợp kết quả thành báo cáo.' } },
      ],
    },
    {
      title: { en: 'One chunk fails', vi: 'Một chunk bị lỗi' },
      steps: [
        { moves: [['job', 'c1'], ['job', 'c2'], ['job', 'c3']], text: { en: 'The chunks start side by side.', vi: 'Các chunk bắt đầu chạy song song.' } },
        { at: ['c2'], tone: 'warn', text: { en: 'Chunk 2 fails halfway.', vi: 'Chunk 2 lỗi giữa chừng.' } },
        { moves: [['c1', 'db'], ['c3', 'db']], text: { en: 'The other chunks still finish and keep their results.', vi: 'Các chunk khác vẫn chạy xong và giữ được kết quả.' } },
        { moves: [['job', 'c2']], text: { en: 'On restart, only chunk 2 runs again.', vi: 'Khi chạy lại, chỉ chunk 2 phải làm lại.' } },
        { moves: [['c2', 'db'], ['db', 'report']], tone: 'ok', text: { en: 'The missing part is saved and the report is complete.', vi: 'Phần còn thiếu được lưu và báo cáo hoàn chỉnh.' } },
      ],
    },
  ],
  'loan-management': [
    {
      title: { en: 'A loan is approved', vi: 'Một khoản vay được duyệt' },
      steps: [
        { moves: [['apply', 'review']], text: { en: 'An application enters the workflow.', vi: 'Hồ sơ vay đi vào quy trình.' } },
        { moves: [['review', 'db']], text: { en: 'Every change of state is saved.', vi: 'Mỗi lần chuyển trạng thái đều được lưu.' } },
        { moves: [['review', 'approve']], text: { en: 'It can move to approval only after review.', vi: 'Hồ sơ chỉ được sang bước phê duyệt sau khi thẩm định.' } },
        { moves: [['approve', 'queue']], text: { en: 'The approval is published to RabbitMQ.', vi: 'Kết quả phê duyệt được gửi vào RabbitMQ.' } },
        { moves: [['queue', 'pay'], ['queue', 'notify']], tone: 'ok', text: { en: 'Disbursement and notification each do their part independently.', vi: 'Giải ngân và thông báo xử lý độc lập với nhau.' } },
      ],
    },
    {
      title: { en: 'The notification module is down', vi: 'Module thông báo ngừng hoạt động' },
      steps: [
        { moves: [['approve', 'queue']], text: { en: 'A loan is approved as usual.', vi: 'Khoản vay được duyệt như bình thường.' } },
        { at: ['notify'], tone: 'warn', text: { en: 'The notification module is not running.', vi: 'Module thông báo đang không chạy.' } },
        { moves: [['queue', 'pay']], text: { en: 'Disbursement continues. It does not depend on notifications.', vi: 'Giải ngân vẫn tiếp tục vì không phụ thuộc vào thông báo.' } },
        { at: ['queue'], text: { en: 'The notification message waits in the queue.', vi: 'Message thông báo nằm chờ trong hàng đợi.' } },
        { moves: [['queue', 'notify']], tone: 'ok', text: { en: 'Once the module is back, the message is delivered.', vi: 'Khi module chạy lại, message được gửi tới.' } },
      ],
    },
    {
      title: { en: 'A slow list', vi: 'Một danh sách tải chậm' },
      steps: [
        { moves: [['review', 'db']], text: { en: 'One query loads the list of loans.', vi: 'Một query tải danh sách khoản vay.' } },
        { moves: [['review', 'db']], tone: 'warn', text: { en: 'Then Hibernate runs another query for every row: the N+1 problem.', vi: 'Sau đó Hibernate chạy thêm một query cho từng dòng: lỗi N+1.' } },
        { at: ['db'], text: { en: 'EXPLAIN shows which of the remaining queries need an index.', vi: 'EXPLAIN cho biết query nào còn lại cần thêm index.' } },
        { moves: [['db', 'review']], tone: 'ok', text: { en: 'The same data now comes back from a single query.', vi: 'Cùng dữ liệu đó giờ được lấy về chỉ bằng một query.' } },
      ],
    },
  ],
};
