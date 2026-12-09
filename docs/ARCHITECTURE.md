# SKU Map — kiến trúc 3 khối

- `src/core`: vòng đời MapLibre, camera mặc định, zoom, resize, click, kiểu Point. Không import UI hoặc plugin.
- `src/ui`: bố cục, CSS, điều phối các hook và giao diện hiện có.
- `src/plugins`: vietnam-34 (địa giới), coordinates (tọa độ), routing (Valhalla), gps (định vị), navigation (GPS liên tục và giọng nói), search (Photon và dữ liệu nội bộ).
- `src/plugins/registry.ts`: điểm export tập trung cho plugin tích hợp lúc build.
- `public/data`: giữ nguyên đường dẫn và dữ liệu gốc.

## Nâng cấp
Sửa plugin tương ứng, giữ nguyên kiểu dữ liệu và hợp đồng hook. Plugin phải dọn marker, layer, watcher, request khi hủy. Không import plugin từ core. UI hiện vẫn điều phối các plugin qua hook; chưa có trình bật/tắt động, event bus, sandbox, hoặc cài plugin ngoài. Giọng nói hiện thuộc navigation. Các plugin có quyền truy cập MapLibre qua MapEngine; đây là ranh giới tổ chức mã nguồn, không phải ranh giới bảo mật.

## Chạy
`npm ci`, `npm run dev`, `npm run build`. Website tĩnh mới nằm ở `out/` sau build. GPS cần HTTPS hoặc localhost. Không dùng out cũ.

## Kiểm tra
`node scripts/check-core.cjs` kiểm tra hướng import. Cần kiểm tra thực tế: bản đồ, 34 tỉnh, xã phường, tọa độ, A/B, tìm kiếm, GPS, tìm đường, dẫn đường và giao diện mobile. Chưa xác nhận build do môi trường thiếu dependency npm.
