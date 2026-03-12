import { 
  Button, 
  Html, 
  Head, 
  Preview, 
  Body, 
  Container, 
  Heading, 
  Text, 
  Section,
  Hr,
  Link,
  Img
} from "@react-email/components";
import * as React from "react";
import { formatKshs } from "@/lib/utils";

export default function EmailTemplate({
  userName = "",
  type = "monthly-report",
  data = {},
}) {
  const isBudgetAlert = type === "budget-alert";
  const brandColor = "#4f46e5"; // Indigo-600
  const alertColor = "#e11d48"; // Rose-600

  return (
    <Html>
      <Head />
      <Preview>
        {isBudgetAlert ? "⚠️ Budget Warning" : `Financial Report for ${data?.month}`}
      </Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          {/* LOGO SECTION */}
          <Section style={styles.logoContainer}>
            <Text style={styles.logoText}>Astro<span style={{color: brandColor}}>Purse</span></Text>
          </Section>

          <Heading style={styles.title}>
            {isBudgetAlert ? "Budget Alert" : "Monthly Financial Report"}
          </Heading>

          <Text style={styles.text}>Hello {userName},</Text>
          
          <Text style={styles.text}>
            {isBudgetAlert 
              ? `You've utilized ${data?.percentageUsed?.toFixed(1)}% of your monthly budget limit.`
              : `Here’s your financial high-level summary for ${data?.month}:`
            }
          </Text>

          {/* MAIN STATS BOX */}
          <Section style={styles.statsContainer}>
            <table style={{ width: "100%" }} border="0" cellPadding="0" cellSpacing="0">
              <tr>
                <td style={styles.statCell}>
                  <Text style={styles.statLabel}>{isBudgetAlert ? "Limit" : "Income"}</Text>
                  <Text style={styles.statValue}>
                    {formatKshs(isBudgetAlert ? data?.budgetAmount : data?.stats?.totalIncome)}
                  </Text>
                </td>
                <td style={styles.statCell}>
                  <Text style={styles.statLabel}>Spent</Text>
                  <Text style={{...styles.statValue, color: isBudgetAlert ? alertColor : "#1f2937"}}>
                    {formatKshs(data?.totalExpenses || data?.stats?.totalExpenses)}
                  </Text>
                </td>
                <td style={styles.statCell}>
                  <Text style={styles.statLabel}>Remaining</Text>
                  <Text style={{...styles.statValue, color: "#16a34a"}}>
                    {formatKshs(isBudgetAlert 
                      ? (data?.budgetAmount - data?.totalExpenses) 
                      : (data?.stats?.totalIncome - data?.stats?.totalExpenses))}
                  </Text>
                </td>
              </tr>
            </table>
          </Section>

          {/* MONTHLY REPORT SPECIFIC: CATEGORIES */}
          {type === "monthly-report" && data?.stats?.byCategory && (
            <Section style={styles.section}>
              <Heading style={styles.subHeading}>Expenses by Category</Heading>
              {Object.entries(data?.stats.byCategory).map(([category, amount]) => (
                <div key={category} style={styles.row}>
                  <Text style={{ margin: 0, fontWeight: "500" }}>{category}</Text>
                  <Text style={{ margin: 0, fontWeight: "bold" }}>{formatKshs(amount)}</Text>
                </div>
              ))}
            </Section>
          )}

          {/* AI INSIGHTS */}
          {data?.insights && (
            <Section style={styles.section}>
              <Heading style={styles.subHeading}>✨ AstroAI Intelligence</Heading>
              {data.insights.map((insight, index) => (
                <Text key={index} style={styles.insightText}>
                  • {insight}
                </Text>
              ))}
            </Section>
          )}

          <Section style={{ textAlign: "center", marginTop: "32px" }}>
            <Button
              href="https://astropurse.com/dashboard"
              style={styles.button}
            >
              Go to Dashboard
            </Button>
          </Section>

          <Hr style={styles.hr} />
          
          <Text style={styles.footer}>
            © {new Date().getFullYear()} AstroPurse Finance Platform. <br />
            Designed to help you reach the stars, financially.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const styles = {
  body: {
    backgroundColor: "#f8fafc",
    fontFamily: 'HelveticaNeue,Helvetica,Arial,sans-serif',
    padding: "20px 0",
  },
  container: {
    backgroundColor: "#ffffff",
    margin: "0 auto",
    padding: "40px",
    borderRadius: "16px",
    border: "1px solid #e2e8f0",
  },
  logoContainer: {
    textAlign: "center",
    marginBottom: "24px",
  },
  logoText: {
    fontSize: "24px",
    fontWeight: "900",
    letterSpacing: "-1px",
    margin: "0",
    color: "#0f172a",
  },
  title: {
    color: "#0f172a",
    fontSize: "28px",
    fontWeight: "bold",
    textAlign: "center",
    margin: "0 0 24px",
  },
  subHeading: {
    color: "#1e293b",
    fontSize: "18px",
    fontWeight: "700",
    margin: "0 0 12px",
  },
  text: {
    color: "#475569",
    fontSize: "16px",
    lineHeight: "1.6",
    margin: "0 0 16px",
  },
  section: {
    marginTop: "24px",
    padding: "24px",
    backgroundColor: "#f1f5f9",
    borderRadius: "12px",
  },
  row: {
    display: "flex",
    flexDirection: "row",
    justifyContent: "space-between",
    padding: "10px 0",
    borderBottom: "1px solid #cbd5e1",
  },
  statsContainer: {
    margin: "24px 0",
    padding: "24px",
    backgroundColor: "#ffffff",
    borderRadius: "12px",
    border: "1px solid #e2e8f0",
  },
  statCell: {
    textAlign: "center",
    padding: "0 10px",
  },
  statLabel: {
    fontSize: "12px",
    color: "#64748b",
    textTransform: "uppercase",
    fontWeight: "700",
    letterSpacing: "0.5px",
    margin: "0 0 4px",
  },
  statValue: {
    fontSize: "20px",
    fontWeight: "800",
    color: "#0f172a",
    margin: "0",
  },
  insightText: {
    color: "#334155",
    fontSize: "14px",
    margin: "0 0 8px",
    fontStyle: "italic",
  },
  button: {
    backgroundColor: "#4f46e5",
    color: "#fff",
    padding: "14px 24px",
    borderRadius: "12px",
    fontWeight: "bold",
    textDecoration: "none",
    fontSize: "16px",
    display: "inline-block",
  },
  hr: {
    borderColor: "#e2e8f0",
    margin: "40px 0 20px",
  },
  footer: {
    color: "#94a3b8",
    fontSize: "12px",
    textAlign: "center",
    lineHeight: "1.5",
  },
};