# Rally 11

Game bóng bàn arcade một người đấu với máy. Bản đầu dùng JavaScript, SVG và Electron. Sân và các khớp chuyển động dùng SVG, nhân vật mặc vest được ghép từ các ảnh PNG nền trong suốt. Quỹ đạo bóng được tính theo ba trục và hiển thị ở góc nhìn cố định sau bàn.

## Chơi thử

Mở `index.html` trong trình duyệt. Giữ thư mục `assets/` cạnh các tệp HTML, JavaScript và CSS. Bản này chạy ngoại tuyến, không cần cài thư viện.

Để chạy cửa sổ desktop trên Windows hoặc macOS, dùng Node.js 22 LTS trở lên và npm. Lần cài đầu cần mạng để tải Electron.

```sh
npm install
npm start
```

## Cách chơi

Bạn điều khiển vận động viên áo xanh lá số 11 ở gần màn hình. Đối thủ mặc vest đen đứng bên kia bàn. Di chuyển để căn mặt vợt với bóng. Tay cầm vợt tự điều chỉnh theo độ cao của bóng khi đánh trả.

| Thao tác | Điều khiển |
| --- | --- |
| Giao bóng | Bấm nút Giao bóng, chuột trái hoặc Space |
| Di chuyển ngang | Di chuột, A/D hoặc phím mũi tên trái/phải |
| Đỡ bóng | Đưa vợt đến đúng vị trí. Game tự căn độ cao và đỡ bóng |
| Đổi hướng | Đón bóng lệch tâm vợt để đánh sang góc khác |
| Đập nhanh | Bấm chuột trái hoặc Space sau khi bóng nảy bên mình, sát lúc bóng tới vợt |
| Tạm dừng hoặc tiếp tục | Esc hoặc nút tạm dừng |
| Bắt đầu lại | Nút mũi tên vòng phía trên bên phải |

Chấm vàng trên bảng điểm chỉ bên giao bóng. Máy tự giao khi đến lượt. Mỗi bên giao hai lượt, từ 10–10 đổi giao mỗi điểm. Ai đạt ít nhất 11 điểm và hơn đối thủ hai điểm sẽ thắng.

## Nhân vật vest đen

Mở [trang xem thử](assets/characters/black-suit/preview.html) sau khi tải source. Bạn có thể đổi mắt, miệng và tư thế tay, hoặc nhấn vào từng chi tiết để tải PNG. Bộ ảnh gồm 38 tệp, trong đó có cả các tư thế ghép sẵn và các chi tiết để tự ghép. Ảnh tham khảo chỉ có nửa người nhìn từ phía trước. Phần lưng, chân và các động tác bóng bàn được vẽ bổ sung.

Trong trận đấu, khuôn mặt chính diện xuất hiện trên nhân vật đối thủ và bên cạnh chữ Máy trên bảng điểm. Đầu, thân áo, hai đoạn tay áo, bàn tay, đồng hồ và vợt của đối thủ chuyển động theo khớp. Các góc mặt và biểu cảm khác có trong bộ ảnh để dùng độc lập.

## Kiểm thử và đóng gói

Chạy `npm test` để kiểm tra luật chơi bằng Node.js. Các bài kiểm thử này không cần Electron.

Sau `npm install`, chạy lệnh tương ứng trên từng hệ điều hành. Tệp đầu ra nằm trong `dist/`.

| Hệ điều hành dùng để build | Lệnh | Đầu ra dự kiến |
| --- | --- | --- |
| Windows x64 | `npm run dist:win` | Tệp .exe portable |
| macOS | `npm run dist:mac` | Tệp .dmg universal cho Intel và Apple Silicon |

Cần kiểm tra bản đóng gói trên máy thật và cấu hình chữ ký ứng dụng trước khi phát hành rộng rãi.

## Mã nguồn

- `main.js` mở và quản lý cửa sổ Electron.
- `index.html`, `style.css` chứa sân, nhân vật, vợt, bóng, bảng điểm và các nút.
- `match.js` tính vật lý ở 120 bước mỗi giây, xử lý AI, giao bóng và điểm số.
- `play.js` xử lý bàn phím, chuột, âm thanh, phép chiếu và chuyển động vai, khuỷu tay, cổ tay khi đánh bóng.
- `match.test.js` kiểm tra lượt giao, bóng lỗi, đập bóng và thắng cách biệt hai điểm.

## Các phần nên làm tiếp

1. Chạy thử hai bản desktop, kiểm tra âm thanh, độ trễ chuột, thay đổi kích thước cửa sổ và tạm dừng khi chuyển ứng dụng.
2. Chơi thử với người mới để chỉnh tốc độ, tầm đỡ và độ chính xác của máy. Bản hiện tại hỗ trợ căn độ cao và giới hạn hướng đánh để dễ làm quen.
3. Nếu muốn điều khiển nâng cao, thêm góc nghiêng mặt vợt, bóng xoáy và phản ứng khi bóng chạm mép lưới. Hiện bóng thấp chạm lưới bị tính lỗi ngay.
4. Khi cơ chế đánh đã ổn định, có thể bổ sung chế độ hai người, đồng bộ trận qua mạng và tích hợp Steam.
