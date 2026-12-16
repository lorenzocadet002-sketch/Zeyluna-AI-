<!-- Modified by Zeyluna AI contributors in 2026. Extended and adapted for Zeyluna AI, based on an original component. Original copyright and licence notices are retained; see LICENSE, NOTICE and THIRD-PARTY-NOTICES.md. -->
# Zeyluna AI

[![GitHub stars](https://github.com/lorenzocadet002-sketch/zeyluna-ai)](https://github.com/lorenzocadet002-sketch/zeyluna-ai)
[![Discord](https://img.shields.io/badge/Discord-Join%20the%20community-5865F2?labelColor=black&style=for-the-badge&logo=discord&logoColor=white)](https://discord.gg/RWwKa2Sn7h)
[![Download on the App Store](https://img.shields.io/badge/App%20Store-Download%20for%20iPhone-black?labelColor=black&style=for-the-badge&logo=apple&logoColor=white)](https://github.com/lorenzocadet002-sketch/zeyluna-ai)
[![Get Android on Google Play](https://img.shields.io/badge/Google%20Play-Get%20the%20app-black?labelColor=black&style=for-the-badge&logo=googleplay&logoColor=white)](https://github.com/lorenzocadet002-sketch/zeyluna-ai)

![Zeyluna AI — AI teammates you actually own](./docs/readme-hero.png)

Zeyluna AI เป็น AI agent โอเพนซอร์สสำหรับ bot ที่ทำงานต่อเนื่องและผู้ช่วยที่ self-host บนเครื่องคุณ มีบนเว็บ เดสก์ท็อป Electron และมือถือ นำโมเดลและ computer provider มาเองหรือรันทั้งสแต็ก local ได้

รายละเอียดเพิ่มที่ [Zeyluna AI](https://github.com/lorenzocadet002-sketch/zeyluna-ai)

## เริ่มเร็ว (published images)

ต้องมี Docker Engine, Compose plugin, curl และ OpenSSL ไม่ต้อง clone หรือติดตั้ง Node

```bash
mkdir -p zeyluna && cd zeyluna &&
curl -fsSLO https://github.com/lorenzocadet002-sketch/zeyluna-ai &&
bash install-images.sh
```

สคริปต์ดาวน์โหลด Compose สร้าง `.env` พร้อม secret แบบสุ่ม แล้วสตาร์ท Zeyluna AI รันซ้ำจะเก็บ `.env` เดิมไว้

เปิด [http://127.0.0.1:5173](http://127.0.0.1:5173) สมัครบัญชี แล้วเชื่อมโมเดล Docker computers เปิดอยู่ตามค่าเริ่มต้น

แท็ก image ค่าเริ่มต้นคือ `edge` รายละเอียดติดตั้งบนเซิร์ฟเวอร์ดู [คู่มือ self-host](./docs/th-TH/self-host.md)

## รันบนเซิร์ฟเวอร์

bot ทำงานต่อเมื่อ backend รันบนเซิร์ฟเวอร์ ใช้ installer เดียวกันบน VPS แล้วเชื่อมจากเดสก์ท็อป มือถือ หรือเบราว์เซอร์

```bash
bash install-images.sh --prepare-only
# edit .env: SANDBOX_PROVIDER=boat (or e2b / daytona / createos) with its API key, ZEYLUNA_HOST=your.domain
bash install-images.sh
```

ใส่ HTTPS หน้า port 5173 ในแอปเดสก์ท็อปเลือก **Existing instance** แล้วใส่ที่อยู่ `https://`

## ภาษา UI

หากต้องการใช้ภาษาไทยบนเว็บหรือในแอปเดสก์ท็อป ให้เลือก **ไทย** ใน **ตั้งค่า (Settings) → Language**

## เอกสาร

- [Self-host](./docs/th-TH/self-host.md)
- [การตั้งค่า](./docs/th-TH/self-host-configuration.md)
- [Secrets](./docs/th-TH/self-host-secrets.md)
- [บัญชีและการลงชื่อเข้าใช้](./docs/th-TH/self-host-accounts.md)
- [โมเดล](./docs/th-TH/self-host-models.md)
- [Production](./docs/th-TH/self-host-production.md)
- [สำรองและกู้คืน](./docs/th-TH/self-host-backups.md)
- [อัปเกรด](./docs/th-TH/self-host-upgrading.md)
- [แก้ปัญหา](./docs/th-TH/troubleshooting.md)
- [เริ่มต้นใช้งาน](./docs/th-TH/getting-started.md)
- [Bot และแชท](./docs/th-TH/bots-and-chats.md)
- [เชื่อมแอป](./docs/th-TH/integrations.md)
- [Routines](./docs/th-TH/routines.md)
- [การอนุมัติ](./docs/th-TH/approvals.md)
- [คอมพิวเตอร์ของ bot](./docs/th-TH/computer.md)
- [ความจำ](./docs/th-TH/memory.md)

คำถามและไอเดียพูดคุยได้ใน [ชุมชน Discord ของ Zeyluna AI](https://discord.gg/RWwKa2Sn7h)
