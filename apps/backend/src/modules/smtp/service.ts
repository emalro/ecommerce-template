import { ProviderSendNotificationDTO } from "@medusajs/framework/types"
import { AbstractNotificationProviderService } from "@medusajs/framework/utils"
import nodemailer, { Transporter } from "nodemailer"

type Options = { url: string; from: string }

export default class SmtpNotificationService extends AbstractNotificationProviderService {
  static identifier = "smtp"

  private transporter: Transporter
  private from: string

  constructor(_: Record<string, unknown>, options: Options) {
    super()
    this.transporter = nodemailer.createTransport(options.url)
    this.from = options.from
  }

  async send({ to, content }: ProviderSendNotificationDTO) {
    const { messageId } = await this.transporter.sendMail({
      from: this.from,
      to,
      subject: content?.subject,
      html: content?.html,
    })
    return { id: messageId }
  }
}
