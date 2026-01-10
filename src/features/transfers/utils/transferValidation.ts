import { checkAvailableQuantity } from './quantityValidation';

export const validateTransferQuantity = (
  productCode: string, 
  quantity: number, 
  productName?: string,
  projectId?: number
) => {
  if (quantity && projectId) {
    checkAvailableQuantity(projectId, productCode, quantity).then(result => {
      if (!result.isValid) {
        const productInfo = productName ? `Product: ${productName}\n` : `Product Code: ${productCode}\n`;
        alert(`${productInfo}${result.message}`);
      }
    }).catch(error => {
      console.error('Validation error:', error);
    });
  }
};
