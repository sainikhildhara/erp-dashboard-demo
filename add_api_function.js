const fs = require('fs');

// Read the file
let content = fs.readFileSync('src/pages/NewTransfer.tsx', 'utf8');

// Find where to insert the function (after getAuthHeaders function)
const insertPoint = content.indexOf('const handleOpenSerialDialog = (item: IndentItem) => {');

// The function to insert
const newFunction = `
  // Check available quantity API call
  const checkAvailableQuantity = async (projectId: number, productCode: string): Promise<number> => {
    try {
      const url = getApiUrl(\`\${API_CONFIG.ENDPOINTS.AVAILABLE_QUANTITY}?ProjectId=\${projectId}&ProductCode=\${productCode}\`);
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
        throw new Error(\`HTTP error! status: \${response.status}\`);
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
`;

// Insert the function
content = content.slice(0, insertPoint) + newFunction + '\n' + content.slice(insertPoint);

// Write back to file
fs.writeFileSync('src/pages/NewTransfer.tsx', content);
console.log('Added checkAvailableQuantity function');
