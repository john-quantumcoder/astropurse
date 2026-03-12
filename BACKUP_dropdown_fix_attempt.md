# BACKUP: Dropdown Fix Attempt State
# Created: 2025-03-12
# Purpose: Save current state before making massive changes

## Current Modified Files:

### 1. globals.css - Current State
```css
/* 5. FINAL FIX: CSS Containment and Portal Targeting */
/* Prevent main layout from creating stacking context issues */
main {
  contain: layout style paint !important;
  isolation: isolate !important;
}

/* Force portal containers to render outside all stacking contexts */
[data-radix-portal] {
  contain: layout style paint !important;
  position: fixed !important;
  z-index: 99999 !important;
  top: 0 !important;
  left: 0 !important;
  width: 100vw !important;
  height: 100vh !important;
  pointer-events: none !important;
}

[data-radix-portal] > * {
  pointer-events: auto !important;
}

/* Specific targeting for dropdown content */
[data-radix-select-content],
[data-radix-popover-content] {
  position: absolute !important;
  z-index: 99999 !important;
  contain: layout style paint !important;
}

/* Reset form container stacking context */
.transaction-form-container,
form,
.space-y-6 {
  contain: layout !important;
  isolation: auto !important;
  position: relative !important;
  z-index: auto !important;
}
```

### 2. transaction-form.jsx - Current Dropdown Configurations
```jsx
{/* Category Selection - NO PORTAL, MAX Z-INDEX */}
<SelectContent className="z-[99999]">
  {filteredCategories.map((cat) => (
    <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
  ))}
</SelectContent>

{/* Account Selection - WITH PORTAL */}
<SelectContent portal className="z-[9999]">
  {accounts.map((account) => (
    <SelectItem key={account.id} value={account.id}>
      {account.name} ({formatKshs(account.balance)})
    </SelectItem>
  ))}
</SelectContent>

{/* Date Picker - WITH PORTAL */}
<PopoverContent className="w-auto p-0 z-[9999]" align="start" portal>
  <Calendar mode="single" selected={date} onSelect={(d) => setValue("date", d)} />
</PopoverContent>

{/* Recurring Interval - WITH PORTAL */}
<SelectContent portal className="z-[9999]">
  <SelectItem value="DAILY">Daily</SelectItem>
  <SelectItem value="WEEKLY">Weekly</SelectItem>
  <SelectItem value="MONTHLY">Monthly</SelectItem>
  <SelectItem value="YEARLY">Yearly</SelectItem>
</SelectContent>
```

### 3. Base Components - Current State
```jsx
// select.jsx - Base SelectContent
"relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border shadow-md"

// popover.jsx - Base PopoverContent  
"z-50 w-72 origin-(--radix-popover-content-transform-origin) rounded-md border p-4 shadow-md outline-hidden"
```

### 4. Form Container Classes
```jsx
<form className="space-y-6 transaction-form-container">
```

## Problem Summary:
- Dropdowns still overlapping despite maximum z-index (99999)
- CSS containment and isolation applied
- Mixed portal strategy tested (some with portal, some without)
- Issue persists in incognito browser (rules out caching)

## Next Steps for Massive Changes:
1. Can try completely different dropdown implementation
2. Can modify base Radix UI components
3. Can create custom dropdown components
4. Can investigate other layout components causing conflicts

## Files to Restore If Needed:
- app/globals.css (lines 86-125)
- app/(main)/transaction/_components/transaction-form.jsx (dropdown sections)
- components/ui/select.jsx (base z-index)
- components/ui/popover.jsx (base z-index)

## Original Working State (Before Any Changes):
- All SelectContent had: className="z-[200]" portal
- All PopoverContent had: className="w-auto p-0 z-[210]" align="start" portal
- Base components had z-[100] and z-[110]
- Form had className="space-y-6 relative z-auto" style={{ isolation: 'auto' }}
- No CSS containment rules in globals.css
