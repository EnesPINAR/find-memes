import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as nodemailer from 'nodemailer';

@Injectable()
export class MailService {
  private readonly logger = new Logger(MailService.name);

  constructor(private readonly configService: ConfigService) {}

  async sendPasswordResetCode(
    to: string,
    code: string,
    fullName?: string,
  ): Promise<void> {
    const host =
      this.configService.get<string>('SMTP_HOST') || 'smtp.gmail.com';
    const port = Number(this.configService.get<string>('SMTP_PORT') || 465);
    const user = (this.configService.get<string>('SMTP_USER') || '').trim();
    const pass = (this.configService.get<string>('SMTP_PASS') || '').trim();
    const from =
      (this.configService.get<string>('SMTP_FROM') || '').trim() ||
      (user ? `"Meme'ini Bul" <${user}>` : `"Meme'ini Bul" <noreply@memeini.local>`);

    if (!user || !pass) {
      this.logger.warn(
        `SMTP_USER veya SMTP_PASS tanımlı değil. Geliştirme modu şifre sıfırlama kodu (${to}): ${code}`,
      );
      return;
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });

    const greeting = fullName ? `Merhaba ${fullName},` : 'Merhaba,';
    const text = `${greeting}\n\nMeme'ini Bul şifre sıfırlama kodunuz: ${code}\n\nBu kod 15 dakika geçerlidir ve tek kullanımlıktır. Bu talebi siz yapmadıysanız bu e-postayı görmezden gelebilirsiniz.`;
    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 20px; border: 3px solid #000000; border-radius: 18px; background: #FFFDF7;">
        <h2 style="margin: 0 0 12px; color: #000000;">Meme'ini Bul 🔐</h2>
        <p style="color: #334155; font-size: 14px; line-height: 1.5;">${greeting}</p>
        <p style="color: #334155; font-size: 14px; line-height: 1.5;">
          Hesabınızın şifresini sıfırlamak için aşağıdaki <strong>6 haneli doğrulama kodunu</strong> uygulamaya girin:
        </p>
        <div style="margin: 18px 0; padding: 14px; background: #FFE600; border: 3px solid #000000; border-radius: 14px; text-align: center; font-size: 28px; font-weight: 800; letter-spacing: 6px; color: #000000;">
          ${code}
        </div>
        <p style="color: #64748B; font-size: 12px; line-height: 1.4;">
          Bu kod <strong>15 dakika</strong> geçerlidir. Eğer şifre sıfırlama talebini siz başlatmadıysanız bu e-postayı dikkate almayın.
        </p>
      </div>
    `;

    await transporter.sendMail({
      from,
      to,
      subject: "Meme'ini Bul — Şifre Sıfırlama Kodu",
      text,
      html,
    });
  }
}
