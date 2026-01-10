#!/bin/bash
# Script to update import paths after feature-based refactoring

cd "$(dirname "$0")/src"

# Update common import patterns
find features shared -type f \( -name "*.tsx" -o -name "*.ts" \) -exec sed -i '' \
  -e 's|@/components/ui/|@/shared/components/ui/|g' \
  -e 's|@/components/|@/shared/components/|g' \
  -e 's|@/hooks/|@/shared/hooks/|g' \
  -e 's|@/contexts/AuthContext|@/features/auth/contexts/AuthContext|g' \
  -e 's|@/lib/auth|@/features/auth/services/auth|g' \
  -e 's|@/lib/products|@/features/products/services/products|g' \
  -e 's|@/lib/utils|@/shared/lib/utils|g' \
  -e 's|@/lib/quantityValidation|@/shared/lib/quantityValidation|g' \
  -e 's|@/lib/projects|@/shared/lib/projects|g' \
  -e 's|@/config/|@/shared/config/|g' \
  -e 's|@/utils/|@/shared/utils/|g' \
  -e 's|@/services/mockApiService|@/shared/services/mockApiService|g' \
  {} \;

echo "Import paths updated"

