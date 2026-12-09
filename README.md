# Bản đồ vector 2D Việt Nam
Next.js 15, React 19, TypeScript, MapLibre GL JS 5, OpenFreeMap. Không cần API key, backend hoặc database. GitHub lưu mã nguồn, Vercel build và phục vụ website tĩnh; trình duyệt tải tiles trực tiếp từ OpenFreeMap và render WebGL.

## Chạy local
Cần Node.js 22 LTS và npm.

```bash
npm install
npm run dev
```
Mở http://localhost:3000. Kiểm tra bản build bằng `npm run build`; kết quả nằm trong `out/`. Có thể xem bản tĩnh bằng `npm start` (npx serve có thể cần tải gói serve).

## GitHub và Vercel
1. Tạo repository GitHub, giải nén và đưa các file trong thư mục dự án vào root repository.
2. Chạy npm install để tạo package-lock.json, commit cả lockfile.
3. Vercel → Add New Project → Import Git Repository.
4. Framework Preset: Next.js; Build Command: npm run build; Output Directory: out (nếu cần override); Node.js 22.x. Không cần biến môi trường.
5. Deploy. Dùng subdomain vercel.app hoặc cấu hình domain riêng trong Settings → Domains.

## Tính năng
Góc nhìn 2D cố định, zoom/pan, GPS (cần HTTPS hoặc localhost và quyền vị trí), chọn thành phố có sẵn, click/chạm để đánh dấu và sao chép tọa độ, thước tỷ lệ, giao diện responsive. Không có tìm kiếm địa chỉ tự do, chỉ đường hoặc giao thông trực tiếp.

## Dữ liệu và giới hạn
STYLE trong components/MapView.tsx trỏ đến OpenFreeMap Liberty. Trình duyệt cần internet và WebGL. Dữ liệu không được lưu trên Vercel. Giữ nguyên attribution của MapLibre/nguồn dữ liệu. Xem https://www.openstreetmap.org/copyright và https://openfreemap.org/. Khung nhìn và maxBounds chỉ là hình chữ nhật điều hướng, không phải biên giới quốc gia; dữ liệu nền có thể hiển thị nước lân cận. Cần kiểm tra tên địa danh, ranh giới hành chính và chủ quyền biển đảo trước khi phát hành chính thức tại Việt Nam. Không có dữ liệu offline. Phiên bản dependency dùng khoảng semver; lockfile được tạo khi cài đặt. Vercel Hobby dành cho mục đích phi thương mại theo điều khoản của Vercel.

## V2 — Chỉ đường
Chọn Chỉ đường, Xe máy hoặc Ô tô, chọn A và B trên bản đồ rồi bấm Tìm đường. Có thể dùng GPS làm A, đảo chiều hoặc xóa tuyến. Chế độ Tọa độ giữ chức năng cũ.
Dịch vụ demo Valhalla FOSSGIS được gọi trực tiếp từ trình duyệt, có giới hạn sử dụng và không có SLA. Kiểm tra CORS trên domain thật, chính sách sử dụng tại https://github.com/valhalla/valhalla và https://routing.openstreetmap.de/ trước khi mở rộng. Tọa độ A/B được gửi đến dịch vụ bên ngoài. Thời gian chỉ là ước tính, không có giao thông trực tiếp; tuân thủ biển báo thực tế. Không cần API key hay npm package mới.

## V3 — Mobile
Mobile uses a collapsible bottom panel, with the map occupying the remaining viewport. Tap Mở rộng to show controls; tap Thu gọn to maximize the map. Desktop retains the original panel. Selecting A/B explicitly collapses the mobile panel; successful routing also collapses it. No new dependencies.

## V4 – Tìm kiếm điểm B
Nhập ít nhất 3 ký tự, chờ 650 ms để nhận gợi ý Photon, chọn kết quả để đặt B. Ưu tiên gần điểm A, lọc kết quả Việt Nam. Vẫn có thể chọn B trên bản đồ. Photon công cộng chỉ phù hợp thử nghiệm, không SLA; từ khóa và tọa độ A (nếu có) được gửi trực tiếp tới Photon. Cần kiểm thử CORS và build trước khi deploy.

## V5
Điểm B dùng chung tọa độ cho hai cách: chọn trên bản đồ hoặc chọn gợi ý tìm kiếm. Chỉ cần một cách. Nhập chữ chưa chọn gợi ý không thay đổi điểm B đã xác nhận. Chọn điểm mới xóa tuyến cũ. Sau khi chọn, bảng điều khiển mở lại.

## V6
GPS thử vị trí thông thường trước, sau đó thử độ chính xác cao; hiển thị lỗi ngay cạnh nút GPS. Photon tăng thời gian chờ lên 30 giây và có nút thử lại. Giữ nguyên dịch vụ công cộng; chưa xác minh kết nối thực tế. Mobile giữ header cố định và cuộn phần nội dung.

## V7 – Hành chính mới
Nguồn: ZIP vn_provinces_wards_geojson.zip do người dùng cung cấp, repository https://github.com/thanglequoc/vietnamese-provinces-database. 34 tỉnh và 3321 đơn vị cấp xã. Hình học giản lược 0.0007/0.00025 độ, chỉ dùng tham khảo. Lớp xã tải theo tỉnh chọn; tìm kiếm cục bộ dùng điểm đại diện nằm trong hình học, không phải địa chỉ chính xác. Photon vẫn phục vụ POI/đường phố. Chưa có bảng đối chiếu cũ-mới; bản đồ nền vẫn có thể chứa nhãn/ranh giới cũ. Kiểm tra giấy phép dữ liệu gốc trước khi phát hành. Chưa kiểm thử build/API thực tế.

## V8
Một dropdown 34 tỉnh thành; tự căn theo bounding box GeoJSON, bật/tắt xã phường theo tỉnh, thu gọn mobile khi chọn tỉnh. Giữ nguyên GPS, routing và search V7. Chưa kiểm thử production build.

## V9 — Dẫn đường GPS trực tiếp

1. Mở Chỉ đường, chọn xe máy hoặc ô tô và chọn điểm B (tìm kiếm hoặc chạm bản đồ).
2. Nhấn **Bắt đầu dẫn đường GPS**. Không cần chọn A: ứng dụng lấy vị trí GPS thực tế và tính tuyến mới.
3. Cấp quyền vị trí; bật Giọng nói nếu muốn. Bám GPS tự động tắt khi kéo bản đồ, có thể bật lại.
4. Kết thúc để trở lại giao diện V8. Khi đến đích, theo dõi GPS tự dừng.

Tính năng: GPS liên tục, mũi tên hướng đi, tốc độ, khoảng cách và ETA ước tính, hướng dẫn từng chặng từ Valhalla, tự tính lại đường khi lệch tuyến, thông báo đến đích. Giọng nói dùng Web Speech API, phụ thuộc giọng tiếng Việt của thiết bị và ngôn ngữ phản hồi của Valhalla. GPS kém chính xác bị bỏ qua; lệch tuyến cần 3 lần đo liên tiếp, giới hạn gọi lại API tối thiểu 15 giây. ETA ước tính theo tỷ lệ chiều dài còn lại, không có giao thông trực tiếp. Không phải hệ thống dẫn đường an toàn chuyên dụng; tuân thủ biển báo, không thao tác khi lái xe.

Cần HTTPS (hoặc localhost), Internet, quyền GPS và giữ trang mở. Trình duyệt có thể ngừng GPS khi chạy nền/tắt màn hình. API công cộng không có cam kết SLA; hướng dẫn tiếng Việt và định tuyến xe máy cần kiểm tra thực tế.

Kiểm tra phát hành: đã kiểm tra cú pháp TypeScript/TSX và biên dịch strict hai module routing/navigation, thử hình học tuyến đường bằng dữ liệu giả lập. Chưa chạy Next.js build hoặc kiểm thử GPS/API thực tế do môi trường không tải được dependencies npm. Khi triển khai, chạy `npm ci`, `npm run build` và thử trên thiết bị thật trước khi sử dụng.

## V9.1 — Mobile
Nút Dẫn đường GPS luôn hiện trên mobile; chọn B rồi bắt đầu GPS. Có nút chọn B trực tiếp trên bản đồ. Ưu tiên nhóm chỉ đường trong bảng cuộn, tăng vùng chạm và giữ nút GPS dễ truy cập. Cần HTTPS. Chưa kiểm thử thiết bị thực tế.
