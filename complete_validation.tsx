// Complete validation implementation for NewTransfer.tsx

// Add this after line 138 (after the closing brace of getAuthHeaders function):

  // Check available quantity API call
  const checkAvailableQuantity = async (projectId: number, productCode: string): Promise<number> => {
    try {
      const url = getApiUrl(`${API_CONFIG.ENDPOINTS.AVAILABLE_QUANTITY}?ProjectId=${projectId}&ProductCode=${productCode}`);
      console.log("Checking available quantity with URL:", url);
      
      const response = await fetch(url, {
        method: "GET",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        mode: "cors",
        credentials: "omit",
      });
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log("Available quantity API Response:", data);
      
      if (data.status === 0 && data.data && Array.isArray(data.data) && data.data.length > 0) {
        return data.data[0].IsAvailableQty || 0;
      }
      
      
      return 0;
    } catch (error) {
      console.error("Error checking available quantity:", error);
      return 0;
    }
  };

// Replace the handleTransferingQtyChange function (around line 153):

  // Handle transfering quantity changes - with validation for products WITHOUT serial numbers
  const handleTransferingQtyChange "/ " productCode: string, value: string) => {
    // Only allow numerical values
    const numericValue = value.replace(/[^0-9]/g, "");

    // Update the state first
    setTransferingQuantities(prev => ({
      ...prev,
      [productCode]: {
        ...prev[productCode],
        qty: numericValue
      }
    }));

    // Check available quantity if value is entered and we have source project
    if (numericValue && filters.source) {
      const projectId = parseInt(filters.source);
      const availableQty = await checkAvailableQuantity(projectId, productCode);
      const enteredQty = parseFloat(numericValue);

      if (enteredQty > availableQty) {
        const errorMsg = `Quantity not available. Available quantity: ${availableQty}`;
        alert(errorMsg);

        // Reset the quantity to empty
        setTransferingQuantities(prev => ({
          ...prev,
          [productCode]: {
            ...prev[productCode],
            qty: ""
          }
        }));
      }
    }
  };

// Add after handleCloseSerialDialog function (around line 149):

  // Handle OK button click in serial dialog - with validation for products WITH serial numbers
  const handleSerialDialogOK = async () => {
    if (!currentSerialItem || !filters.source) return;

    const projectId = parseInt(filters.source);
    const selectedCount = selectedSerialNumbers[currentSerialItem.ProductCode]?.length || 0;

    // Check available quantity
    const availableQty = await checkAvailableQuantity(projectId, currentSerialItem.ProductCode);

    if (selectedCount > availableQty) {
      const errorMsg = `Quantity not available. Available quantity: ${availableQty}`;
      alert(errorMsg);
      return; // Don't close the dialog
    }

    // If validation passes, close the dialog
    handleCloseSerialDialog();
  };

