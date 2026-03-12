import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Link,
  Preview,
  Section,
  Text,
  Button,
  Hr,
  Row,
  Column,
  Font,
} from "@react-email/components";
import { formatKshs } from "@/lib/utils";

export default function FinancialPulseEmail({
  userName,
  weekStart,
  weekEnd,
  weeklyIncome,
  weeklyExpenses,
  netWeekly,
  savingsRate,
  totalBalance,
  topCategories,
  transactionCount,
  insights,
}) {
  return (
    <Html>
      <Head>
        <Font
          fontFamily="Inter"
          fallbackFontFamily="sans-serif"
          webFont={{
            url: "https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap",
            format: "woff2",
          }}
          fontWeight={400}
          fontStyle="normal"
        />
      </Head>
      <Preview>Your weekly financial summary from AstroPurse</Preview>
      <Body style={main}>
        <Container style={container}>
          {/* Header Section */}
          <Section style={header}>
            <Heading style={headerTitle}>🌟 Weekly Financial Pulse</Heading>
            <Text style={headerSubtitle}>
              Your personal finance summary for {weekStart} - {weekEnd}
            </Text>
          </Section>

          {/* Welcome Message */}
          <Section style={section}>
            <Text style={greeting}>Hello {userName},</Text>
            <Text style={paragraph}>
              Here's your weekly financial overview to help you stay on top of your wealth-building journey!
            </Text>
          </Section>

          {/* Key Metrics Cards */}
          <Section style={section}>
            <Row style={metricsRow}>
              <Column style={metricColumn} align="center">
                <div style={metricCardPositive}>
                  <Text style={metricLabel}>Income</Text>
                  <Text style={metricValue}>{formatKshs(weeklyIncome)}</Text>
                </div>
              </Column>
              <Column style={metricColumn} align="center">
                <div style={metricCardNegative}>
                  <Text style={metricLabel}>Expenses</Text>
                  <Text style={metricValue}>{formatKshs(weeklyExpenses)}</Text>
                </div>
              </Column>
              <Column style={metricColumn} align="center">
                <div style={metricCardNeutral}>
                  <Text style={metricLabel}>Net Position</Text>
                  <Text style={metricValue}>{formatKshs(netWeekly)}</Text>
                </div>
              </Column>
            </Row>
          </Section>

          {/* Savings Rate */}
          <Section style={section}>
            <div style={savingsCard}>
              <Text style={savingsLabel}>Savings Rate</Text>
              <Text style={savingsValue}>{savingsRate.toFixed(1)}%</Text>
              <Text style={savingsMessage}>
                {savingsRate >= 20 
                  ? "Excellent! You're building wealth consistently." 
                  : savingsRate >= 10 
                  ? "Good progress! Keep pushing for 20%." 
                  : "Let's work on increasing your savings rate."
                }
              </Text>
            </div>
          </Section>

          {/* Top Spending Categories */}
          {topCategories.length > 0 && (
            <Section style={section}>
              <Heading style={sectionTitle}>Top Spending Categories</Heading>
              {topCategories.map(([category, amount], index) => (
                <div key={category} style={categoryItem}>
                  <div style={categoryDot} />
                  <Text style={categoryName}>{category}</Text>
                  <Text style={categoryAmount}>{formatKshs(amount)}</Text>
                </div>
              ))}
            </Section>
          )}

          {/* AI Insights */}
          {insights && insights.length > 0 && (
            <Section style={section}>
              <Heading style={sectionTitle}>💡 Astro's Insights</Heading>
              {insights.map((insight, index) => (
                <div key={index} style={insightCard}>
                  <Text style={insightText}>• {insight}</Text>
                </div>
              ))}
            </Section>
          )}

          {/* Account Balance */}
          <Section style={section}>
            <div style={balanceCard}>
              <Text style={balanceLabel}>Total Balance Across All Accounts</Text>
              <Text style={balanceValue}>{formatKshs(totalBalance)}</Text>
            </div>
          </Section>

          {/* Activity Summary */}
          <Section style={section}>
            <Text style={activityText}>
              You recorded <strong>{transactionCount}</strong> transactions this week. 
              Consistent tracking is the first step to financial mastery!
            </Text>
          </Section>

          {/* CTA Button */}
          <Section style={section}>
            <Button href="https://astropurse.vercel.app/dashboard" style={button}>
              View Full Dashboard
            </Button>
          </Section>

          <Hr style={hr} />

          {/* Footer */}
          <Section style={footer}>
            <Text style={footerText}>
              This weekly pulse helps you stay accountable to your financial goals. 
              Keep up the great work!
            </Text>
            <Text style={footerSignature}>
              Best regards,<br />
              The AstroPurse Team 🚀
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

// Styles
const main = {
  backgroundColor: "#f8fafc",
  fontFamily: "Inter, sans-serif",
  margin: 0,
  padding: 0,
};

const container = {
  backgroundColor: "#ffffff",
  margin: "0 auto",
  padding: "40px 20px",
  maxWidth: "600px",
  borderRadius: "16px",
  boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
};

const header = {
  textAlign: "center",
  marginBottom: "32px",
};

const headerTitle = {
  fontSize: "32px",
  fontWeight: "700",
  color: "#1e293b",
  margin: "0 0 8px 0",
};

const headerSubtitle = {
  fontSize: "16px",
  color: "#64748b",
  margin: "0",
};

const section = {
  marginBottom: "32px",
};

const greeting = {
  fontSize: "18px",
  fontWeight: "600",
  color: "#1e293b",
  margin: "0 0 16px 0",
};

const paragraph = {
  fontSize: "16px",
  color: "#475569",
  lineHeight: "1.6",
  margin: "0",
};

const metricsRow = {
  display: "flex",
  gap: "16px",
};

const metricColumn = {
  flex: 1,
};

const metricCardPositive = {
  backgroundColor: "#f0fdf4",
  border: "1px solid #bbf7d0",
  borderRadius: "12px",
  padding: "16px",
  textAlign: "center",
};

const metricCardNegative = {
  backgroundColor: "#fef2f2",
  border: "1px solid #fecaca",
  borderRadius: "12px",
  padding: "16px",
  textAlign: "center",
};

const metricCardNeutral = {
  backgroundColor: "#f8fafc",
  border: "1px solid #e2e8f0",
  borderRadius: "12px",
  padding: "16px",
  textAlign: "center",
};

const metricLabel = {
  fontSize: "12px",
  fontWeight: "500",
  color: "#64748b",
  textTransform: "uppercase",
  letterSpacing: "0.5px",
  margin: "0 0 8px 0",
};

const metricValue = {
  fontSize: "20px",
  fontWeight: "700",
  color: "#1e293b",
  margin: "0",
};

const savingsCard = {
  background: "linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)",
  borderRadius: "12px",
  padding: "24px",
  textAlign: "center",
  color: "white",
};

const savingsLabel = {
  fontSize: "14px",
  fontWeight: "500",
  opacity: 0.9,
  margin: "0 0 8px 0",
};

const savingsValue = {
  fontSize: "28px",
  fontWeight: "700",
  margin: "0 0 12px 0",
};

const savingsMessage = {
  fontSize: "14px",
  opacity: 0.9,
  margin: "0",
};

const sectionTitle = {
  fontSize: "20px",
  fontWeight: "600",
  color: "#1e293b",
  margin: "0 0 16px 0",
};

const categoryItem = {
  display: "flex",
  alignItems: "center",
  gap: "12px",
  marginBottom: "12px",
};

const categoryDot = {
  width: "8px",
  height: "8px",
  backgroundColor: "#3b82f6",
  borderRadius: "50%",
};

const categoryName = {
  fontSize: "14px",
  color: "#475569",
  flex: 1,
  margin: "0",
};

const categoryAmount = {
  fontSize: "14px",
  fontWeight: "600",
  color: "#1e293b",
  margin: "0",
};

const insightCard = {
  backgroundColor: "#fef3c7",
  border: "1px solid #fbbf24",
  borderRadius: "8px",
  padding: "12px",
  marginBottom: "8px",
};

const insightText = {
  fontSize: "14px",
  color: "#92400e",
  margin: "0",
};

const balanceCard = {
  backgroundColor: "#f1f5f9",
  borderRadius: "12px",
  padding: "20px",
  textAlign: "center",
};

const balanceLabel = {
  fontSize: "14px",
  color: "#64748b",
  margin: "0 0 8px 0",
};

const balanceValue = {
  fontSize: "24px",
  fontWeight: "700",
  color: "#1e293b",
  margin: "0",
};

const activityText = {
  fontSize: "14px",
  color: "#64748b",
  textAlign: "center",
  margin: "0",
};

const button = {
  backgroundColor: "#1e293b",
  color: "white",
  padding: "12px 24px",
  borderRadius: "8px",
  textDecoration: "none",
  fontWeight: "600",
  display: "inline-block",
};

const hr = {
  border: "none",
  borderTop: "1px solid #e2e8f0",
  margin: "32px 0",
};

const footer = {
  textAlign: "center",
};

const footerText = {
  fontSize: "14px",
  color: "#64748b",
  margin: "0 0 16px 0",
};

const footerSignature = {
  fontSize: "14px",
  color: "#1e293b",
  margin: "0",
};
