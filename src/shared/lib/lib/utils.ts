import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// File parsing utilities
export const parseCSV = (csvText: string) => {
  const lines = csvText.split('\n');
  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  const data = lines.slice(1).filter(line => line.trim());
  
  if (data.length === 0) return null;
  
  const values = data[0].split(',').map(v => v.trim());
  const result: Record<string, string> = {};
  
  headers.forEach((header, index) => {
    if (values[index]) {
      result[header] = values[index];
    }
  });
  
  return result;
};

export const parseExcel = async (file: File): Promise<Record<string, string> | null> => {
  try {
    // For Excel files, we'll use a simple approach by reading as text
    // In a production environment, you might want to use a library like xlsx
    const text = await file.text();
    return parseCSV(text);
  } catch (error) {
    console.error('Error parsing Excel file:', error);
    return null;
  }
};

export const validateFileType = (file: File, allowedTypes: string[]): boolean => {
  const fileExtension = file.name.split('.').pop()?.toLowerCase();
  return allowedTypes.includes(fileExtension || '');
};

export const formatCurrency = (value: string | number): string => {
  const numValue = typeof value === 'string' ? parseFloat(value) : value;
  if (isNaN(numValue)) return '0';
  return numValue.toLocaleString('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2
  });
};

export const validateAlphanumeric = (value: string): boolean => {
  return /^[a-zA-Z0-9]+$/.test(value);
};

export const validateNumeric = (value: string): boolean => {
  return /^[0-9]+$/.test(value);
};

export const validateCurrency = (value: string): boolean => {
  return /^[0-9]+(\.[0-9]{1,2})?$/.test(value);
};
