# Portfolio & CV

Web và CV dùng chung dữ liệu trong `src/data/`. Sửa ở đó, web, HTML và PDF cùng cập nhật.

| Lệnh | Việc |
| --- | --- |
| `npm run dev` | Xem trên máy, gồm cả dự án nháp. Nút tải PDF chỉ chạy sau khi build |
| `npm run build` | Build web vào `dist/`, xuất CV vào `dist/downloads/` (quá 2 trang sẽ báo lỗi) |
| `npm run preview` | Xem bản đã build, giống hệt bản deploy |
| `npm run cv:private` | Xuất CV có số điện thoại vào `private/output/` |

Cần Node 22.12+ và Google Chrome (hoặc đặt `CHROME_PATH`).

## Cập nhật nội dung

- **Thêm dự án:** sửa `src/data/projects/new-project-a.yaml`, xoá hết `[MẪU]`, đổi `draft: false`.
- **Trang case study:** đặt `caseStudy: true`. Mỗi ý trong `highlights` có thể thêm `why` (giải thích), `nodes` (khối được tô sáng). Tình huống mô phỏng nằm ở `src/data/scenarios.ts`.
- **Sơ đồ:** thêm vào `src/data/systems.ts`, khoá là tên file dự án. Cả bản 3D và bản tĩnh đều vẽ từ đây.
- **Thông tin chung, kỹ năng:** `src/data/profile.yaml`. Công ty: `src/data/companies.yaml`.
- **Số điện thoại:** tạo `private/contact.yaml` với dòng `phone: "+84 ..."`. Thư mục `private/` không được commit.

## 3D

Cảnh 3D tải sau khi trang đã hiện. Máy yếu, chế độ tiết kiệm dữ liệu hoặc giảm chuyển động sẽ thấy sơ đồ tĩnh. Thêm `?3d` vào URL để ép bật khi thử.

## Deploy

Push lên `main` của repo `thinhvn96/thinhvn96.github.io`, GitHub Actions tự build và đăng. Cần bật một lần: Settings → Pages → Source: **GitHub Actions**.
