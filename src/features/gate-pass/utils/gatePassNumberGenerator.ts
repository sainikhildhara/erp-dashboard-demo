/**
 * Gate Pass Number Generation Utility
 * 
 * This utility generates unique, professional gate pass numbers in series format.
 * The format follows: GP-YYYY-NNNNNN where:
 * - GP: Gate Pass prefix
 * - YYYY: Current year
 * - NNNNNN: Sequential 6-digit number (padded with zeros)
 * 
 * Features:
 * - Auto-incrementing sequential numbers
 * - Year-based organization
 * - Professional format
 * - Persistent storage using localStorage
 * - Single unified counter for all gate passes (internal and external)
 */
export interface GatePassNumberConfig {
  prefix: string;
  year: number;
  sequence: number;
}

export type GatePassType = 'internal' | 'external';

const STORAGE_KEY_PREFIX = 'gatePassCounter_';
const SEQUENCE_LENGTH = 6;

/**
 * Migrates old separate counters (internal/external) to the unified counter
 * This ensures continuity when transitioning from separate to unified counters
 * @param year - Year to migrate (defaults to current year)
 * @returns The migrated sequence number
 */
const migrateToUnifiedCounter = (year: number): number => {
  const unifiedKey = `${STORAGE_KEY_PREFIX}${year}`;
  const internalKey = `${STORAGE_KEY_PREFIX}internal_${year}`;
  const externalKey = `${STORAGE_KEY_PREFIX}external_${year}`;
  
  try {
    // Check if unified counter already exists
    const unifiedValue = localStorage.getItem(unifiedKey);
    if (unifiedValue) {
      return parseInt(unifiedValue, 10);
    }
    
    // Get values from old separate counters
    const internalValue = localStorage.getItem(internalKey);
    const externalValue = localStorage.getItem(externalKey);
    
    const internalSeq = internalValue ? parseInt(internalValue, 10) : 0;
    const externalSeq = externalValue ? parseInt(externalValue, 10) : 0;
    
    // Use the maximum to ensure no duplicates
    const maxSeq = Math.max(internalSeq, externalSeq);
    
    // Save to unified counter
    if (maxSeq > 0) {
      localStorage.setItem(unifiedKey, maxSeq.toString());
      
      // Clean up old counters (optional - can be commented out if you want to keep them)
      localStorage.removeItem(internalKey);
      localStorage.removeItem(externalKey);
    }
    
    return maxSeq;
  } catch (error) {
    console.warn('Failed to migrate counters:', error);
    return 0;
  }
};

/**
 * Generates a unique professional gate pass number
 * Note: All gate passes (internal and external) use the same sequential counter
 * @param type - Type of gate pass ('internal' or 'external') - kept for compatibility but not used in generation
 * @returns Generated gate pass number in format GP-YYYY-NNNNNN
 */
export const generateGatePassNumber = (type: GatePassType): string => {
  const currentYear = new Date().getFullYear();
  // Use a single unified counter for all gate passes regardless of type
  const storageKey = `${STORAGE_KEY_PREFIX}${currentYear}`;
  
  // Migrate old counters if needed
  migrateToUnifiedCounter(currentYear);
  
  // Get current sequence number from localStorage
  let currentSequence = getCurrentSequence(storageKey);
  
  // Increment sequence
  currentSequence++;
  
  // Save updated sequence to localStorage
  localStorage.setItem(storageKey, currentSequence.toString());
  
  // Generate the gate pass number
  const sequenceString = currentSequence.toString().padStart(SEQUENCE_LENGTH, '0');
  const gatePassNumber = `GP-${currentYear}-${sequenceString}`;
  
  return gatePassNumber;
};

/**
 * Gets the current sequence number for a given storage key
 * @param storageKey - localStorage key for the sequence
 * @returns Current sequence number (defaults to 0 if not found)
 */
const getCurrentSequence = (storageKey: string): number => {
  try {
    const storedSequence = localStorage.getItem(storageKey);
    return storedSequence ? parseInt(storedSequence, 10) : 0;
  } catch (error) {
    console.warn('Failed to retrieve sequence from localStorage:', error);
    return 0;
  }
};

/**
 * Gets the next gate pass number without incrementing the counter
 * Note: All gate passes (internal and external) use the same sequential counter
 * @param type - Type of gate pass ('internal' or 'external') - kept for compatibility but not used
 * @returns Next gate pass number that would be generated
 */
export const getNextGatePassNumber = (type: GatePassType): string => {
  const currentYear = new Date().getFullYear();
  // Use a single unified counter for all gate passes regardless of type
  const storageKey = `${STORAGE_KEY_PREFIX}${currentYear}`;
  
  // Migrate old counters if needed
  migrateToUnifiedCounter(currentYear);
  
  const currentSequence = getCurrentSequence(storageKey);
  const nextSequence = currentSequence + 1;
  
  const sequenceString = nextSequence.toString().padStart(SEQUENCE_LENGTH, '0');
  return `GP-${currentYear}-${sequenceString}`;
};

/**
 * Resets the sequence counter for a specific year
 * Note: All gate passes (internal and external) use the same sequential counter
 * @param type - Type of gate pass ('internal' or 'external') - kept for compatibility but not used
 * @param year - Year to reset (defaults to current year)
 */
export const resetGatePassSequence = (type: GatePassType, year?: number): void => {
  const targetYear = year || new Date().getFullYear();
  // Use a single unified counter for all gate passes regardless of type
  const storageKey = `${STORAGE_KEY_PREFIX}${targetYear}`;
  
  try {
    localStorage.removeItem(storageKey);
  } catch (error) {
    console.warn('Failed to reset sequence in localStorage:', error);
  }
};

/**
 * Gets statistics about gate pass numbers generated
 * Note: All gate passes (internal and external) use the same sequential counter
 * @returns Object containing total count and individual counts (for backward compatibility)
 */
export const getGatePassStats = (): { internal: number; external: number; total: number } => {
  const currentYear = new Date().getFullYear();
  
  // Migrate old counters if needed
  migrateToUnifiedCounter(currentYear);
  
  // Use unified counter
  const storageKey = `${STORAGE_KEY_PREFIX}${currentYear}`;
  const total = getCurrentSequence(storageKey);
  
  // For backward compatibility, return same total for both internal and external
  // This reflects that they now share the same counter
  return {
    internal: total,
    external: total,
    total: total
  };
};

/**
 * Validates if a gate pass number follows the correct format
 * @param gatePassNumber - Gate pass number to validate
 * @returns True if the format is valid, false otherwise
 */
export const validateGatePassNumber = (gatePassNumber: string): boolean => {
  const pattern = /^GP-\d{4}-\d{6}$/;
  return pattern.test(gatePassNumber);
};

/**
 * Extracts information from a gate pass number
 * @param gatePassNumber - Gate pass number to parse
 * @returns Object containing parsed information or null if invalid
 */
export const parseGatePassNumber = (gatePassNumber: string): {
  prefix: string;
  year: number;
  sequence: number;
} | null => {
  if (!validateGatePassNumber(gatePassNumber)) {
    return null;
  }
  
  const parts = gatePassNumber.split('-');
  return {
    prefix: parts[0],
    year: parseInt(parts[1], 10),
    sequence: parseInt(parts[2], 10)
  };
};
