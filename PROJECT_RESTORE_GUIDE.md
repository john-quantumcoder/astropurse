# PROJECT RESTORE GUIDE - AstroPurse
# Use this guide to restore the project to the current state if massive changes break functionality

## 🔄 QUICK RESTORE CHECKLIST

### Step 1: Restore CSS Changes
**File**: `app/globals.css`
**Action**: Delete lines 86-125 (the dropdown fix CSS)
**What to Remove**:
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

### Step 2: Restore Transaction Form Dropdowns
**File**: `app/(main)/transaction/_components/transaction-form.jsx`

**Category Dropdown (around line 368)**:
```jsx
// Change FROM:
<SelectContent className="z-[99999]">

// Change TO:
<SelectContent portal className="z-[200]">
```

**Account Dropdown (around line 389)**:
```jsx
// Change FROM:
<SelectContent portal className="z-[9999]">

// Change TO:
<SelectContent portal className="z-[200]">
```

**Date Picker (around line 415)**:
```jsx
// Change FROM:
<PopoverContent className="w-auto p-0 z-[9999]" align="start" portal>

// Change TO:
<PopoverContent className="w-auto p-0 z-[210]" align="start" portal>
```

**Recurring Interval (around line 463)**:
```jsx
// Change FROM:
<SelectContent portal className="z-[9999]">

// Change TO:
<SelectContent portal className="z-[200]">
```

**Form Container (around line 272)**:
```jsx
// Change FROM:
className="space-y-6 transaction-form-container"

// Change TO:
className="space-y-6 relative z-auto" style={{ isolation: 'auto' }}
```

### Step 3: Restore Base UI Components

**File**: `components/ui/select.jsx` (line 62)
```jsx
// Change FROM:
"relative z-50 max-h-(--radix-select-content-available-height) min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border shadow-md"

// Change TO:
"relative z-[100] max-h-(--radix-select-content-available-height) min-w-[8rem] origin-(--radix-select-content-transform-origin) overflow-x-hidden overflow-y-auto rounded-md border shadow-md"
```

**File**: `components/ui/popover.jsx` (line 33)
```jsx
// Change FROM:
"z-50 w-72 origin-(--radix-popover-content-transform-origin) rounded-md border p-4 shadow-md outline-hidden"

// Change TO:
"z-[110] w-72 origin-(--radix-popover-content-transform-origin) rounded-md border p-4 shadow-md outline-hidden"
```

## 🗂️ FILES TO DELETE (Cleanup)
1. `COMPLETE_PROJECT_BACKUP.md`
2. `BACKUP_dropdown_fix_attempt.md`
3. `RESTORE_original_dropdown_state.js`
4. `FILE_CHANGE_LOG.md`
5. `PROJECT_RESTORE_GUIDE.md` (this file)

## ✅ VERIFICATION CHECKLIST
After restoring, verify:
- [ ] Development server starts without errors
- [ ] Transaction form loads correctly
- [ ] All dropdowns open (even if overlapping)
- [ ] AI scanner works
- [ ] Dashboard loads
- [ ] Authentication works
- [ ] Database operations work

## 🚀 FINAL STEPS
1. Restart development server: `npm run dev`
2. Clear browser cache
3. Test core functionality
4. Project should be back to original state with dropdown overlapping issue (but everything else working)

## 📞 IF RESTORE FAILS
1. Check git history: `git log --oneline`
2. Check file modifications: `git status`
3. Restore from git if needed: `git checkout HEAD -- .`
4. Contact support with specific error messages

## 🎯 REMEMBER
This restore guide brings you back to the state where:
- ✅ All features work
- ✅ No breaking changes
- ⚠️ Dropdown overlapping issue exists (original problem)
- ✅ Ready to try different approach
