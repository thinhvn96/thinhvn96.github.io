import type { Lang } from './cv';

export const site = {
  en: {
    work: 'Work', experience: 'Experience', skills: 'Skills', contact: 'Contact', cv: 'Download CV', viewCv: 'View CV online',
    see: 'See the work', email: 'Email me', read: 'Read the case study',
    theme: 'Switch between light and dark', other: 'Tiếng Việt', skip: 'Skip to content', home: 'All work', next: 'Next case study',
    built: 'What I worked on', role: 'Role', client: 'Client', time: 'Period', teamLabel: 'Team', people: (n: number) => `${n} people`,
    simulate: 'See how it behaves', play: 'Play', pause: 'Pause', replay: 'Play again', stack: 'Technology', education: 'Education', languages: 'Languages',
    overview: 'Drawing of the payment, collateral and loan systems', diagram: (t: string) => `Simplified architecture of the ${t}`,
    note: 'A simplified illustration of the approach, not the real system or its data. The client is not named, for confidentiality.',
    missing: 'This page does not exist', back: 'Go to the home page',
  },
  vi: {
    work: 'Dự án', experience: 'Kinh nghiệm', skills: 'Kỹ năng', contact: 'Liên hệ', cv: 'Tải CV', viewCv: 'Xem CV trên web',
    see: 'Xem dự án', email: 'Gửi email', read: 'Xem chi tiết dự án',
    theme: 'Chuyển giao diện sáng và tối', other: 'English', skip: 'Đến nội dung chính', home: 'Tất cả dự án', next: 'Dự án tiếp theo',
    built: 'Phần tôi thực hiện', role: 'Vai trò', client: 'Khách hàng', time: 'Thời gian', teamLabel: 'Đội ngũ', people: (n: number) => `${n} người`,
    simulate: 'Xem hệ thống xử lý', play: 'Chạy', pause: 'Dừng', replay: 'Chạy lại', stack: 'Công nghệ', education: 'Học vấn', languages: 'Ngoại ngữ',
    overview: 'Hình vẽ ba hệ thống thanh toán, tài sản đảm bảo và khoản vay', diagram: (t: string) => `Kiến trúc rút gọn: ${t}`,
    note: 'Hình minh hoạ rút gọn cho cách xử lý, không phải hệ thống hay dữ liệu thật. Tên khách hàng được giữ kín vì lý do bảo mật.',
    missing: 'Trang này không tồn tại', back: 'Về trang chủ',
  },
} as const;

/** Adds the /vi prefix. `path` starts with "/". */
export const href = (lang: Lang, path: string) => (lang === 'vi' ? `/vi${path}` : path);
export const cvFile = (lang: Lang) =>
  // The PDF only exists after a build.
  import.meta.env.DEV ? href(lang, '/cv/') : `/downloads/Vu-Ngoc-Thinh-CV-${lang}.pdf`;
