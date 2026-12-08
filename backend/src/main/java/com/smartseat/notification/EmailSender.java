package com.smartseat.notification;

import jakarta.mail.MessagingException;
import jakarta.mail.internet.MimeMessage;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;

/**
 * Sends HTML email with an inline QR image. With app.mail.enabled=false (the default for development)
 * nothing leaves the machine: the email is written to the log instead.
 */
@Component
public class EmailSender {

    private static final Logger log = LoggerFactory.getLogger(EmailSender.class);

    private final ObjectProvider<JavaMailSender> mailSender;
    private final boolean enabled;
    private final String from;

    public EmailSender(ObjectProvider<JavaMailSender> mailSender,
                       @Value("${app.mail.enabled}") boolean enabled,
                       @Value("${app.mail.from}") String from) {
        this.mailSender = mailSender;
        this.enabled = enabled;
        this.from = from;
    }

    public void send(String to, EmailTemplates.Rendered email, byte[] qrPng) {
        if (!enabled) {
            log.info("""

                    ---------- EMAIL (not sent: app.mail.enabled=false) ----------
                    To: {}
                    Subject: {}

                    {}--------------------------------------------------------------""", to, email.subject(), email.text());
            return;
        }
        JavaMailSender sender = mailSender.getIfAvailable();
        if (sender == null) {
            log.warn("Email is enabled but no mail server is configured; skipping email to {}", to);
            return;
        }
        try {
            MimeMessage message = sender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, StandardCharsets.UTF_8.name());
            helper.setFrom(from);
            helper.setTo(to);
            helper.setSubject(email.subject());
            helper.setText(email.text(), email.html()); // plain-text fallback + HTML
            if (qrPng != null) {
                helper.addInline("qr", new ByteArrayResource(qrPng), "image/png");
            }
            sender.send(message);
            log.info("Sent email \"{}\" to {}", email.subject(), to);
        } catch (MessagingException e) {
            throw new IllegalStateException("Could not build email", e);
        }
    }
}
