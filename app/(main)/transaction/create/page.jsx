import { getUserAccounts } from "@/actions/dashboard";
import { defaultCategories } from "@/data/categories";
import React from "react";
import AddTransactionForm from "../_components/transaction-form";
import { getTransaction } from "@/actions/transaction";

// Make sure searchParams is awaited
const AddTransactionPage = async ({ searchParams }) => {
  const accounts = await getUserAccounts();
  
  // NEXT.JS 15 FIX:
  const params = await searchParams; 
  const editId = params?.edit;

  let initialData = null;
  if (editId) {
    // This will now receive a string, not a Promise
    initialData = await getTransaction(editId);
  }

  return (
    <div className="max-w-3xl mx-auto px-5">
      <h1 className="text-5xl gradient-title mb-8">
        {editId ? "Edit" : "Add"} Transaction
      </h1>

      <AddTransactionForm
        accounts={accounts}
        categories={defaultCategories}
        editMode={!!editId}
        initialData={initialData}
      />
    </div>
  );
};

export default AddTransactionPage;