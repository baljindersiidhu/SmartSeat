package com.smartseat.notification;

import org.springframework.web.util.HtmlUtils;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.time.Duration;
import java.time.format.DateTimeFormatter;
import java.util.Locale;

/**
 * HTML emails built with tables and inline styles, which is what Gmail, Outlook and phone mail apps
 * render reliably. Every value that came from a user is HTML-escaped.
 */
public final class EmailTemplates {

    private static final String GREEN = "#0F5E3C";
    private static final String GREEN_DARK = "#0A4329";
    private static final String YELLOW = "#F2C230";
    private static final String INK = "#22272E";
    private static final String GREY = "#6B7480";
    private static final String LINE = "#DCE1DE";
    private static final String BG = "#F5F7F6";
    private static final String FONT = "font-family:Arial,Helvetica,sans-serif;";

    private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("EEE, d MMM yyyy", Locale.ENGLISH);
    private static final DateTimeFormatter TIME = DateTimeFormatter.ofPattern("HH:mm", Locale.ENGLISH);

    private EmailTemplates() {
    }

    public record Rendered(String subject, String html, String text) {
    }

    // ------------------------------------------------------------------ confirmation

    public static Rendered confirmation(TicketData t) {
        String subject = "Your SmartSeat ticket " + t.pnr() + ": " + t.fromCity() + " to " + t.toCity()
                + ", " + DAY.format(t.departAt());

        StringBuilder rows = new StringBuilder();
        for (TicketData.Passenger p : t.passengers()) {
            rows.append("<tr>")
                    .append(td(esc(p.name()) + " <span style=\"color:" + GREY + ";\">(" + p.age() + ")</span>", "left"))
                    .append(td("<span style=\"display:inline-block;background:" + GREEN + ";color:#fff;font-weight:bold;"
                            + "border-radius:6px;padding:3px 9px;\">" + esc(p.seats()) + "</span>", "right"))
                    .append("</tr>");
        }

        String seatChange = t.hasSeatChange()
                ? "<tr><td style=\"padding:0 32px 8px;\"><div style=\"" + FONT + "background:#FDF3CF;border-radius:8px;"
                + "padding:12px 14px;font-size:14px;color:" + INK + ";\">Your booking includes a seat change. The conductor "
                + "will show you to your next seat at the stop.</div></td></tr>"
                : "";

        String body = ""
                + heading("Your seat is booked, " + esc(firstName(t.recipientName())) + ".",
                "Show the QR code or your PNR to the conductor when you board.")
                // PNR + QR
                + "<tr><td style=\"padding:8px 32px 0;\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"border:2px solid " + GREEN + ";border-radius:14px;\">"
                + "<tr><td style=\"" + FONT + "padding:18px 20px;vertical-align:middle;\">"
                + "<div style=\"font-size:12px;color:" + GREY + ";\">PNR</div>"
                + "<div style=\"font-size:26px;font-weight:bold;letter-spacing:1px;color:" + INK + ";\">" + esc(t.pnr()) + "</div>"
                + "<div style=\"margin-top:8px;font-size:13px;color:" + GREY + ";\">" + esc(t.operatorName()) + ", "
                + esc(t.busName()) + " (" + esc(t.busRegistration()) + ")</div>"
                + "</td><td width=\"132\" style=\"padding:12px;text-align:right;vertical-align:middle;\">"
                + "<img src=\"cid:qr\" width=\"116\" height=\"116\" alt=\"Ticket QR code\" style=\"display:block;margin-left:auto;\">"
                + "</td></tr></table></td></tr>"
                // journey
                + "<tr><td style=\"padding:20px 32px 4px;\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\"><tr>"
                + stopCell(TIME.format(t.departAt()), t.fromCity(), t.fromStop(), "left")
                + "<td style=\"" + FONT + "text-align:center;font-size:12px;color:" + GREY + ";white-space:nowrap;padding:0 8px;\">"
                + duration(t) + "<br><span style=\"color:" + YELLOW + ";font-size:18px;\">&#9679;&#8212;&#8212;&#9679;</span><br>"
                + t.distanceKm() + " km</td>"
                + stopCell(TIME.format(t.arriveAt()), t.toCity(), t.toStop(), "right")
                + "</tr></table>"
                + "<p style=\"" + FONT + "margin:12px 0 0;font-size:14px;color:" + INK + ";\"><b>" + DAY.format(t.departAt())
                + "</b>. Please reach the boarding point 15 minutes early.</p>"
                + "</td></tr>"
                + seatChange
                // passengers
                + "<tr><td style=\"padding:16px 32px 0;\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\">"
                + "<tr>" + th("Traveller", "left") + th("Seat", "right") + "</tr>"
                + rows
                + "<tr><td style=\"" + FONT + "padding:14px 0 0;font-size:15px;font-weight:bold;color:" + INK + ";\">Total paid</td>"
                + "<td style=\"" + FONT + "padding:14px 0 0;font-size:20px;font-weight:bold;color:" + INK + ";text-align:right;\">"
                + money(t.totalAmount()) + "</td></tr>"
                + "</table></td></tr>"
                + button("View your ticket", t.ticketUrl())
                + note("You can cancel for a full refund up to 1 hour before boarding from My trips.");

        String text = "Your seat is booked.\n\nPNR: " + t.pnr() + "\n" + t.fromCity() + " (" + t.fromStop() + ") "
                + TIME.format(t.departAt()) + " to " + t.toCity() + " (" + t.toStop() + ") " + TIME.format(t.arriveAt())
                + "\n" + DAY.format(t.departAt()) + "\nBus: " + t.operatorName() + ", " + t.busName() + " ("
                + t.busRegistration() + ")\n" + passengersText(t) + "Total paid: " + money(t.totalAmount())
                + "\n\nView your ticket: " + t.ticketUrl() + "\n";
        return new Rendered(subject, layout(subject, body), text);
    }

    // ------------------------------------------------------------------ cancellation

    public static Rendered cancellation(TicketData t, boolean byOperator) {
        String subject = (byOperator ? "Your trip was cancelled by the operator: " : "Booking cancelled: ")
                + t.pnr() + ", " + t.fromCity() + " to " + t.toCity();
        String intro = byOperator
                ? esc(t.operatorName()) + " has cancelled this trip. We are sorry for the trouble."
                : "Your booking has been cancelled as you asked.";
        String body = ""
                + heading("Booking " + esc(t.pnr()) + " is cancelled", intro)
                + "<tr><td style=\"padding:8px 32px 0;\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"background:" + BG + ";border-radius:12px;\">"
                + "<tr><td style=\"" + FONT + "padding:16px 18px;font-size:14px;color:" + INK + ";line-height:22px;\">"
                + "<b>" + esc(t.fromCity()) + " to " + esc(t.toCity()) + "</b><br>"
                + DAY.format(t.departAt()) + ", " + TIME.format(t.departAt()) + "<br>"
                + esc(t.operatorName()) + ", " + esc(t.busName())
                + "</td><td style=\"" + FONT + "padding:16px 18px;text-align:right;vertical-align:top;\">"
                + "<div style=\"font-size:12px;color:" + GREY + ";\">Refund</div>"
                + "<div style=\"font-size:22px;font-weight:bold;color:" + GREEN + ";\">" + money(t.totalAmount()) + "</div>"
                + "</td></tr></table></td></tr>"
                + button("Book another seat", t.ticketUrl().replaceAll("/bookings/\\d+$", "/"))
                + note("The full amount goes back to your original payment method. Banks usually show it within 5 to 7 working days.");
        String text = "Booking " + t.pnr() + " is cancelled.\n" + t.fromCity() + " to " + t.toCity() + ", "
                + DAY.format(t.departAt()) + "\nRefund: " + money(t.totalAmount()) + " to your original payment method.\n";
        return new Rendered(subject, layout(subject, body), text);
    }

    // ------------------------------------------------------------------ building blocks

    private static String layout(String title, String rows) {
        return "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"UTF-8\">"
                + "<meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>" + esc(title) + "</title></head>"
                + "<body style=\"margin:0;padding:0;background:" + BG + ";\">"
                + "<table role=\"presentation\" width=\"100%\" cellspacing=\"0\" cellpadding=\"0\" style=\"background:" + BG + ";\"><tr>"
                + "<td align=\"center\" style=\"padding:24px 12px;\">"
                + "<table role=\"presentation\" width=\"600\" cellspacing=\"0\" cellpadding=\"0\" style=\"width:100%;max-width:600px;"
                + "background:#ffffff;border-radius:16px;overflow:hidden;\">"
                // header: highway-sign green with a milestone stripe
                + "<tr><td style=\"background:" + GREEN + ";padding:20px 32px;" + FONT + "\">"
                + "<span style=\"display:inline-block;width:14px;height:18px;background:#fff;border-top:6px solid " + YELLOW + ";"
                + "border-radius:2px 2px 7px 7px;vertical-align:middle;\"></span>"
                + "<span style=\"color:#fff;font-size:20px;font-weight:bold;vertical-align:middle;margin-left:8px;\">SmartSeat</span>"
                + "</td></tr>"
                + "<tr><td style=\"height:4px;background:" + YELLOW + ";line-height:4px;font-size:0;\">&nbsp;</td></tr>"
                + rows
                + "<tr><td style=\"" + FONT + "padding:24px 32px;background:" + GREEN_DARK + ";color:#c9dccf;font-size:12px;line-height:18px;\">"
                + "SmartSeat sells bus seats by the stretch, so you pay only for the kilometres you travel.<br>"
                + "This email was sent because a booking was made with this address."
                + "</td></tr>"
                + "</table></td></tr></table></body></html>";
    }

    private static String heading(String title, String subtitle) {
        return "<tr><td style=\"" + FONT + "padding:28px 32px 12px;\">"
                + "<h1 style=\"margin:0;font-size:24px;line-height:30px;color:" + INK + ";\">" + title + "</h1>"
                + "<p style=\"margin:6px 0 0;font-size:15px;line-height:22px;color:" + GREY + ";\">" + subtitle + "</p>"
                + "</td></tr>";
    }

    private static String stopCell(String time, String city, String stop, String align) {
        return "<td style=\"" + FONT + "text-align:" + align + ";vertical-align:top;\">"
                + "<div style=\"font-size:28px;font-weight:bold;color:" + INK + ";\">" + time + "</div>"
                + "<div style=\"font-size:15px;font-weight:bold;color:" + INK + ";\">" + esc(city) + "</div>"
                + "<div style=\"font-size:12px;color:" + GREY + ";\">" + esc(stop) + "</div></td>";
    }

    private static String th(String label, String align) {
        return "<td style=\"" + FONT + "padding:0 0 8px;font-size:12px;color:" + GREY + ";text-align:" + align
                + ";border-bottom:1px solid " + LINE + ";\">" + label + "</td>";
    }

    private static String td(String html, String align) {
        return "<td style=\"" + FONT + "padding:10px 0;font-size:14px;color:" + INK + ";text-align:" + align
                + ";border-bottom:1px solid " + LINE + ";\">" + html + "</td>";
    }

    private static String button(String label, String url) {
        return "<tr><td style=\"padding:24px 32px 8px;\">"
                + "<a href=\"" + esc(url) + "\" style=\"" + FONT + "display:inline-block;background:" + YELLOW + ";color:" + INK
                + ";font-size:15px;font-weight:bold;text-decoration:none;padding:13px 22px;border-radius:10px;\">" + label + "</a>"
                + "</td></tr>";
    }

    private static String note(String text) {
        return "<tr><td style=\"" + FONT + "padding:8px 32px 24px;font-size:13px;line-height:20px;color:" + GREY + ";\">"
                + text + "</td></tr>";
    }

    private static String passengersText(TicketData t) {
        StringBuilder sb = new StringBuilder();
        for (TicketData.Passenger p : t.passengers()) {
            sb.append("- ").append(p.name()).append(", seat ").append(p.seats()).append('\n');
        }
        return sb.toString();
    }

    private static String duration(TicketData t) {
        long minutes = Duration.between(t.departAt(), t.arriveAt()).toMinutes();
        return (minutes / 60) + "h " + (minutes % 60) + "m";
    }

    static String money(BigDecimal amount) {
        NumberFormat f = NumberFormat.getCurrencyInstance(Locale.forLanguageTag("en-IN"));
        f.setMaximumFractionDigits(0);
        return f.format(amount);
    }

    private static String firstName(String fullName) {
        return fullName == null ? "" : fullName.trim().split("\\s+")[0];
    }

    private static String esc(String s) {
        return s == null ? "" : HtmlUtils.htmlEscape(s);
    }
}
