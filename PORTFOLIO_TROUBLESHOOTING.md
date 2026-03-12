# Portfolio Troubleshooting Guide

## 🔍 **Issue: Portfolio Page Shows No Investments**

### **Step 1: Check Database Schema**
The database schema has been updated to fix the missing transaction relationship:

```prisma
model Investment {
  // ... other fields
  transaction   Transaction? @relation(fields: [transactionId], references: [id])
  // ... other fields
}

model Transaction {
  // ... other fields  
  investment    Investment? @relation(fields: [transactionId], references: [id])
  // ... other fields
}
```

### **Step 2: Run Database Migration**
```bash
cd astropurse
npx prisma generate
npx prisma db push
```

### **Step 3: Test with Debug Page**
Visit `/portfolio/debug` to:
- Check if you have accounts with balance
- See if investments exist in database
- Create a test investment automatically

### **Step 4: Manual Investment Test**
1. Go to `/soko-scout`
2. Select any investment opportunity
3. Choose an account with sufficient funds
4. Click "Invest Now"
5. Check `/portfolio` again

### **Step 5: Check Browser Console**
Open browser dev tools and look for:
- "Getting investments for user: ..."
- "Found user: ..."
- "Raw investments from DB: ..."
- "Processed investments with returns: ..."

## 🚀 **What Should Display in Portfolio**

### **Investment Cards Show:**
- ✅ **Opportunity Name**: "Kenya Power Rights Issue", "Cytonn High Yield Fund", etc.
- ✅ **Account Used**: "From: Personal Account", "From: Savings Account"
- ✅ **Next Return Date**: "Next return: [Tomorrow's Date]"
- ✅ **Category Icon**: 📊 for stocks, 🛡️ for bonds, 🏢 for REITs
- ✅ **Risk Badge**: LOW/MEDIUM/HIGH with color coding
- ✅ **Financial Details**: Invested amount, Returns, ROI, Expected Return

### **Empty State (If No Investments):**
- 🐷 Piggy bank icon
- "Start your wealth journey" message
- "Explore Investment Opportunities" button to Soko Scout

## 🔧 **Debug Information**

### **Enhanced Portfolio Now Includes:**
```javascript
// Each investment object contains:
{
  id: "investment-uuid",
  opportunityId: 1,
  opportunityName: "Kenya Power Rights Issue",
  opportunityCategory: "stocks",
  opportunityRiskLevel: "medium",
  expectedReturn: 18.5,
  amount: 2500,
  returns: 125.50, // Calculated based on days since investment
  status: "ACTIVE",
  createdAt: "2026-03-10T...",
  accountId: "account-uuid",
  nextReturnDate: "2026-03-13T...", // Tomorrow at midnight
  daysSinceInvestment: 2
}
```

### **Automatic Returns System:**
- **Cron Function**: `generateInvestmentReturns`
- **Schedule**: Daily at midnight (`0 0 * * *`)
- **Return Rate**: 1% daily compound growth
- **Account Impact**: Credits same account used for investment
- **Transaction Type**: Creates INCOME with category "INVESTMENT_RETURN"

## 📱 **Testing Checklist**

### **Before Testing:**
- [ ] Database migration applied (`npx prisma db push`)
- [ ] Have at least one account with balance
- [ ] Inngest dev server running (`npm run inngest`)

### **Investment Flow Test:**
1. [ ] Go to `/soko-scout`
2. [ ] Select investment opportunity
3. [ ] Choose account with sufficient funds
4. [ ] Click "Invest Now"
5. [ ] Verify success toast appears
6. [ ] Go to `/portfolio`
7. [ ] Verify investment appears with all details

### **Returns Test:**
1. [ ] Click "Simulate Market Growth" in portfolio
2. [ ] Verify returns are generated
3. [ ] Check account balance increased
4. [ ] Verify new INCOME transactions created

## 🎯 **Expected Portfolio Display**

### **With Investments:**
```
┌─ 📊 Kenya Power Rights Issue  [ACTIVE] [MEDIUM RISK]
│  Invested: KES 2,500    Returns: KES 125.50
│  ROI: 5.02%              Expected: 18.5%
│  📅 Invested on Mar 10, 2026
│  💳 From: Personal Account
│  📈 Next return: Mar 13, 2026
│                              Current Value: KES 2,625.50 (+5.02%)
└─────────────────────────────────────────────────────────────
```

### **Without Investments:**
```
🐷 Start your wealth journey

Begin investing today and watch your wealth grow. 
Explore vetted opportunities on Soko Scout.

[Explore Investment Opportunities]
```

## 🔍 **If Still Not Working:**

1. **Check Database Connection**:
   ```javascript
   // In browser console:
   fetch('/api/debug-db').then(r => r.json()).then(console.log)
   ```

2. **Verify User Authentication**:
   - Check if you're logged in
   - Verify Clerk session is active

3. **Check Network Tab**:
   - Look for failed API calls
   - Check for 401/403 errors

4. **Reset Investment Data**:
   ```sql
   -- In database:
   SELECT * FROM investments WHERE userId = 'your-user-id';
   ```

## 📞 **Support**

If the portfolio still shows no investments after following these steps:
1. Visit `/portfolio/debug` and share the debug output
2. Check browser console for error messages
3. Verify database schema is up to date
4. Ensure all migrations are applied

The portfolio should now display all investments with full details including account information and next return dates!
