import React, { useState, useEffect } from "react";
import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/shared/components/ui/dialog";
import { Badge } from "@/shared/components/ui/badge";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { ArrowLeft, Eye, Package, Calendar, FileText, CheckCircle, XCircle, AlertCircle, ArrowRight, User } from "lucide-react";
import { Link } from "react-router-dom";
import AppBar from "@/shared/components/AppBar";
import { getApiUrl, API_CONFIG, apiFetch } from "@/shared/config/api";
import { PrivilegeWrapper } from "@/shared/components/ui/privilege-components";

// Interface for Accept Inventory data
interface AcceptInventoryItem {
  Id: number;
  STNNo: number;
  "Initiated On": string;
  Status: number;
  ProductId: number;
  "Product Name": string;
  "In Transit Qty": number;
  "Transferred Qty": number;
  "Rejected Qty": number;
  SerialNumber: string | null;
  "From ProjectName": string;
  "To ProjectName": string | null;
  UnitPrice: number;
  GstPer: number;
  Total: number;
  "Invoice Ref": string | null;
  IndentNo: string;
  IndentQty: number;
  IsAsset: boolean;
  IsConsumable: boolean;
  IsInternal: boolean;
  IsExternal: boolean;
  Company: string;
  CompanyAddress: string;
  PartNumber: string;
  Barcode?: string;
  AcceptedBy?: string | null;
  AcceptedOn?: string | null;
  RejectedBy?: string | null;
  RejectedOn?: string | null;
}

interface AcceptInventoryResponse {
  Header: unknown[];
  EditableColumns: unknown[];
  ValueChangeColumns: unknown[];
  TwoFields: unknown[];
  status: number;
  message: string;
  data: AcceptInventoryItem[];
  TotalRecords: number;
}

// Interface for Accept API response
interface AcceptTransferResponse {
  Header: unknown[];
  EditableColumns: unknown[];
  ValueChangeColumns: unknown[];
  TwoFields: unknown[];
  status: number;
  message: string;
  data: null;
  TotalRecords: number;
}

// Interface for Reject API response
interface RejectTransferResponse {
  Header: unknown[];
  EditableColumns: unknown[];
  ValueChangeColumns: unknown[];
  TwoFields: unknown[];
  status: number;
  message: string;
  data: null;
  TotalRecords: number;
}

// Interface for grouped transfer data
interface TransferGroup {
  STNNo: number;
  IndentNo: string;
  InitiatedOn: string;
  fromProjectName: string;
  toProjectName: string | null;
  products: AcceptInventoryItem[];
  totalItems: number;
  totalValue: number;
  status: number;
  acceptedBy?: string | null;
  acceptedOn?: string | null;
  rejectedBy?: string | null;
  rejectedOn?: string | null;
}

const AcceptInventory = () => {
  const [inventoryData, setInventoryData] = useState<AcceptInventoryItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedTransfer, setSelectedTransfer] = useState<TransferGroup | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedProducts, setSelectedProducts] = useState<number[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [showSuccessDialog, setShowSuccessDialog] = useState(false);
  const [showErrorDialog, setShowErrorDialog] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  // Get auth headers helper function
  const getAuthHeaders = (): Record<string, string> => {
    const token = localStorage.getItem('constelli_access_token');
    return token ? { Authorization: `Bearer ${token}` } : {};
  };

  // Check if product is selectable (In Transit Qty > 0)
  const isProductSelectable = (product: AcceptInventoryItem): boolean => {
    return product["In Transit Qty"] > 0;
  };

  // Get selectable products from a transfer
  const getSelectableProducts = (transfer: TransferGroup): AcceptInventoryItem[] => {
    return transfer.products.filter(isProductSelectable);
  };

  // Fetch accept inventory data
  const fetchAcceptInventory = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const url = getApiUrl('/api/ShowAcceptInventory');
      console.log("Fetching accept inventory from URL:", url);
      
      const response = await apiFetch(url, {
        method: "GET",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        mode: "cors",
        credentials: "omit",
      });
      
      console.log("Accept inventory response status:", response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: AcceptInventoryResponse = await response.json();
      console.log("Accept inventory API Response:", data);
      
      if (data.status === 0 && Array.isArray(data.data)) {
        setInventoryData(data.data);
        console.log("Updated accept inventory data:", data.data);
      } else {
        console.warn("Unexpected accept inventory API response structure:", data);
        setInventoryData([]);
      }
    } catch (error) {
      console.error("Error fetching accept inventory:", error);
      setError(error instanceof Error ? error.message : 'Failed to fetch inventory data');
      setInventoryData([]);
    } finally {
      setLoading(false);
    }
  };

  // Group data by STNNo
  const groupDataByTransfer = (): TransferGroup[] => {
    const groupedData: { [key: number]: TransferGroup } = {};
    
    inventoryData.forEach(item => {
      const stnNo = item.STNNo;
      
      if (!groupedData[stnNo]) {
        groupedData[stnNo] = {
          STNNo: stnNo,
          IndentNo: item.IndentNo,
          InitiatedOn: item["Initiated On"],
          fromProjectName: item["From ProjectName"],
          toProjectName: item["To ProjectName"],
          products: [],
          totalItems: 0,
          totalValue: 0,
          status: item.Status,
          acceptedBy: item.AcceptedBy || null,
          acceptedOn: item.AcceptedOn || null,
          rejectedBy: item.RejectedBy || null,
          rejectedOn: item.RejectedOn || null
        };
      }
      
      groupedData[stnNo].products.push(item);
      groupedData[stnNo].totalItems += 1;
      groupedData[stnNo].totalValue += item.Total;
      
      // Update acceptance/rejection info if any product has it and the group doesn't
      if (!groupedData[stnNo].acceptedBy && item.AcceptedBy) {
        groupedData[stnNo].acceptedBy = item.AcceptedBy;
        groupedData[stnNo].acceptedOn = item.AcceptedOn || null;
      }
      if (!groupedData[stnNo].rejectedBy && item.RejectedBy) {
        groupedData[stnNo].rejectedBy = item.RejectedBy;
        groupedData[stnNo].rejectedOn = item.RejectedOn || null;
      }
    });
    
    return Object.values(groupedData).sort((a, b) => b.STNNo - a.STNNo);
  };

  // Handle view transfer details
  const handleViewTransfer = (transfer: TransferGroup) => {
    setSelectedTransfer(transfer);
    setSelectedProducts([]); // Reset selection when opening dialog
    setIsDialogOpen(true);
  };

  // Handle product selection
  const handleProductSelection = (productId: number, checked: boolean) => {
    if (checked) {
      setSelectedProducts(prev => [...prev, productId]);
    } else {
      setSelectedProducts(prev => prev.filter(id => id !== productId));
    }
  };

  // Handle select all products (only selectable ones)
  const handleSelectAll = (checked: boolean) => {
    if (checked && selectedTransfer) {
      const selectableProducts = getSelectableProducts(selectedTransfer);
      setSelectedProducts(selectableProducts.map(p => p.Id));
    } else {
      setSelectedProducts([]);
    }
  };

  // Handle accept selected products
  const handleAccept = async () => {
    if (selectedProducts.length === 0) return;
    
    setIsProcessing(true);
    try {
      const url = getApiUrl('/api/AcceptTransferInventory');
      console.log("Accepting products from URL:", url);
      console.log("Accept request body:", { ids: selectedProducts });
      
      const response = await fetch(url, {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({
          ids: selectedProducts
        }),
        mode: "cors",
        credentials: "omit",
      });
      
      console.log("Accept response status:", response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: AcceptTransferResponse = await response.json();
      console.log("Accept API Response:", data);
      
      if (data.status === 0) {
        // Success
        setSuccessMessage(data.message || `Successfully accepted ${selectedProducts.length} product(s)`);
        setShowSuccessDialog(true);
        setSelectedProducts([]);
        setIsDialogOpen(false);
        // Refresh data
        await fetchAcceptInventory();
      } else {
        // Error
        setErrorMessage(data.message || "Failed to accept products");
        setShowErrorDialog(true);
      }
    } catch (error) {
      console.error("Error accepting products:", error);
      setErrorMessage(error instanceof Error ? error.message : "Error accepting products. Please try again.");
      setShowErrorDialog(true);
    } finally {
      setIsProcessing(false);
    }
  };

  // Handle reject selected products
  const handleReject = async () => {
    if (selectedProducts.length === 0) return;
    
    setIsProcessing(true);
    try {
      const url = getApiUrl('/api/RejectTransitInventory');
      console.log("Rejecting products from URL:", url);
      console.log("Reject request body:", { ids: selectedProducts });
      
      const response = await apiFetch(url, {
        method: "POST",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
        body: JSON.stringify({
          ids: selectedProducts
        }),
        mode: "cors",
        credentials: "omit",
      });
      
      console.log("Reject response status:", response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data: RejectTransferResponse = await response.json();
      console.log("Reject API Response:", data);
      
      if (data.status === 0) {
        // Success
        setSuccessMessage(data.message || `Successfully rejected ${selectedProducts.length} product(s)`);
        setShowSuccessDialog(true);
        setSelectedProducts([]);
        setIsDialogOpen(false);
        // Refresh data
        await fetchAcceptInventory();
      } else {
        // Error
        setErrorMessage(data.message || "Failed to reject products");
        setShowErrorDialog(true);
      }
    } catch (error) {
      console.error("Error rejecting products:", error);
      setErrorMessage(error instanceof Error ? error.message : "Error rejecting products. Please try again.");
      setShowErrorDialog(true);
    } finally {
      setIsProcessing(false);
    }
  };

  // Calculate selected products total value
  const getSelectedProductsTotal = (): number => {
    if (!selectedTransfer) return 0;
    return selectedTransfer.products
      .filter(p => selectedProducts.includes(p.Id))
      .reduce((sum, p) => sum + p.Total, 0);
  };

  // Load data on component mount
  useEffect(() => {
    fetchAcceptInventory();
  }, []);

  const transferGroups = groupDataByTransfer();


  return (
    <div className="min-h-screen bg-background">
      <AppBar
        title="Accept Inventory"
        subtitle="Review and accept incoming inventory transfers"
        showLogo={false}
        backButton={
          <Link to="/">
            <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back
            </Button>
          </Link>
        }
      />

      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-4 sm:px-6 py-8">
          {/* Header */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-foreground mb-2">Accept Inventory</h1>
            <p className="text-muted-foreground">
              Review incoming inventory transfers and accept them into your project
            </p>
          </div>

          {/* Loading State */}
          {loading && (
            <div className="text-center py-12">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-muted-foreground text-lg">Loading inventory transfers...</p>
            </div>
          )}

          {/* Error State */}
          {error && (
            <div className="bg-red-100 border border-red-200 text-red-800 px-4 py-3 rounded-lg mb-8">
              <p className="font-medium">Error loading inventory data</p>
              <p className="text-sm">{error}</p>
            </div>
          )}

          {/* Empty State */}
          {!loading && !error && transferGroups.length === 0 && (
            <div className="text-center py-12">
              <Package className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-xl font-semibold text-foreground mb-2">No Transfers Found</h3>
              <p className="text-muted-foreground">
                There are no inventory transfers waiting for acceptance at this time.
              </p>
            </div>
          )}

          {/* Transfer Cards */}
          {!loading && !error && transferGroups.length > 0 && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {transferGroups.map((transfer) => (
                <Card 
                  key={transfer.STNNo} 
                  className="shadow-lg hover:shadow-xl transition-all duration-300 border-0 bg-white/80 backdrop-blur-sm hover:bg-white/90"
                >
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                          <Package className="w-5 h-5 text-primary" />
                        </div>
                        <div>
                          <CardTitle className="text-lg font-bold">STN-{transfer.STNNo}</CardTitle>
                          <p className="text-sm text-muted-foreground">Transfer #{transfer.STNNo}</p>
                        </div>
                      </div>
                      <Badge 
                        variant="secondary" 
                        className={
                          transfer.status === 1 
                            ? "bg-blue-100 text-blue-800" 
                            : "bg-green-100 text-green-800"
                        }
                      >
                        {transfer.status === 1 ? "Pending" : "Completed"}
                      </Badge>
                    </div>
                  </CardHeader>
                  
                  <CardContent className="space-y-4">
                    {/* Transfer Details */}
                    <div className="space-y-3">
                      <div className="flex items-center space-x-3">
                        <FileText className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium text-foreground">Indent No</p>
                          <p className="text-sm text-muted-foreground font-mono">{transfer.IndentNo}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <Calendar className="w-4 h-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium text-foreground">Initiated On</p>
                          <p className="text-sm text-muted-foreground">
                            {new Date(transfer.InitiatedOn).toLocaleDateString('en-US', {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-3">
                        <ArrowRight className="w-4 h-4 text-muted-foreground" />
                        <div className="flex-1">
                          <p className="text-sm font-medium text-foreground">Transfer</p>
                          <p className="text-sm text-muted-foreground">
                            {transfer.fromProjectName} → {transfer.toProjectName || 'N/A'}
                          </p>
                        </div>
                      </div>
                      
                      {/* Accepted Information */}
                      {transfer.acceptedBy && transfer.acceptedOn && (
                        <div className="flex items-center space-x-3">
                          <CheckCircle className="w-4 h-4 text-green-600" />
                          <div>
                            <p className="text-sm font-medium text-foreground">Accepted</p>
                            <p className="text-sm text-muted-foreground">
                              By {transfer.acceptedBy} on {new Date(transfer.acceptedOn).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        </div>
                      )}
                      
                      {/* Rejected Information */}
                      {transfer.rejectedBy && transfer.rejectedOn && (
                        <div className="flex items-center space-x-3">
                          <XCircle className="w-4 h-4 text-red-600" />
                          <div>
                            <p className="text-sm font-medium text-foreground">Rejected</p>
                            <p className="text-sm text-muted-foreground">
                              By {transfer.rejectedBy} on {new Date(transfer.rejectedOn).toLocaleDateString('en-US', {
                                year: 'numeric',
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit'
                              })}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Summary Stats */}
                    <div className="grid grid-cols-2 gap-4 pt-3 border-t">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-primary">{transfer.totalItems}</p>
                        <p className="text-xs text-muted-foreground">Items</p>
                      </div>
                      <div className="text-center">
                        <p className="text-2xl font-bold text-green-600">₹{transfer.totalValue.toLocaleString()}</p>
                        <p className="text-xs text-muted-foreground">Total Value</p>
                      </div>
                    </div>

                    {/* Action Button */}
                    <div className="pt-4">
                      <Button 
                        onClick={() => handleViewTransfer(transfer)}
                        className="w-full shadow-md hover:shadow-lg transition-all duration-200"
                        size="lg"
                      >
                        <Eye className="w-4 h-4 mr-2" />
                        View Details
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      {/* Transfer Details Dialog - UPDATED TABLE STRUCTURE (NO INDENT QTY) */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-6xl w-[95vw] h-[95vh] max-h-[95vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="flex-shrink-0 p-6 pb-4 border-b bg-white">
            <DialogTitle className="flex items-center">
              <Package className="w-5 h-5 mr-2 text-primary" />
              Transfer Details - STN-{selectedTransfer?.STNNo}
            </DialogTitle>
          </DialogHeader>
          
          <div className="flex-1 flex flex-col overflow-hidden">
            {selectedTransfer && (
              <>
                {/* Transfer Summary - Fixed */}
                <div className="flex-shrink-0 px-6 pt-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-secondary/20 rounded-lg mb-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Transfer Number</p>
                      <p className="font-semibold text-lg">STN-{selectedTransfer.STNNo}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Indent Number</p>
                      <p className="font-semibold text-lg">{selectedTransfer.IndentNo}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Initiated On</p>
                      <p className="font-semibold text-lg">
                        {new Date(selectedTransfer.InitiatedOn).toLocaleDateString('en-US', {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Selection Controls - Fixed */}
                <div className="flex-shrink-0 px-6">
                  <div className="flex items-center justify-between p-4 bg-muted/30 rounded-lg mb-4">
                    <div className="flex items-center space-x-4">
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="selectAll"
                          checked={selectedProducts.length === getSelectableProducts(selectedTransfer).length && getSelectableProducts(selectedTransfer).length > 0}
                          onCheckedChange={handleSelectAll}
                          disabled={isProcessing}
                        />
                        <label htmlFor="selectAll" className="font-medium">Select All (Selectable)</label>
                      </div>
                      <div className="text-sm text-muted-foreground">
                        {selectedProducts.length} of {getSelectableProducts(selectedTransfer).length} selectable selected
                      </div>
                    </div>
                    <div className="text-sm font-medium text-primary">
                      Selected Value: ₹{getSelectedProductsTotal().toLocaleString()}
                    </div>
                  </div>
                </div>

                {/* Products Table - UPDATED COLUMNS (NO INDENT QTY) */}
                <div className="flex-1 overflow-hidden px-6">
                  <h3 className="text-lg font-semibold mb-3">Products ({selectedTransfer.products.length} items)</h3>
                  <div 
                    className="overflow-auto border rounded-lg bg-white"
                    style={{ height: 'calc(100% - 2rem)' }}
                  >
                    <table className="w-full border-collapse">
                      <thead className="bg-muted/50 sticky top-0 z-10">
                        <tr className="border-b">
                          <th className="text-left p-3 font-medium w-12">
                            <Checkbox
                              checked={selectedProducts.length === getSelectableProducts(selectedTransfer).length && getSelectableProducts(selectedTransfer).length > 0}
                              onCheckedChange={handleSelectAll}
                              disabled={isProcessing}
                            />
                          </th>
                          <th className="text-left p-3 font-medium">Product Name</th>
                          <th className="text-left p-3 font-medium">Part Number</th>
                          <th className="text-left p-3 font-medium">Barcode</th>
                          <th className="text-left p-3 font-medium">Serial Number</th>
                          <th className="text-left p-3 font-medium">Transferred Qty</th>
                          <th className="text-left p-3 font-medium">Unit Price</th>
                          <th className="text-left p-3 font-medium">Total</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedTransfer.products.map((product, index) => {
                          const isSelectable = isProductSelectable(product);
                          return (
                            <tr 
                              key={product.Id} 
                              className={`border-b hover:bg-muted/30 ${
                                !isSelectable ? 'bg-muted/20 opacity-60' : ''
                              }`}
                            >
                              <td className="p-3">
                                <Checkbox
                                  checked={selectedProducts.includes(product.Id)}
                                  onCheckedChange={(checked) => handleProductSelection(product.Id, checked as boolean)}
                                  disabled={isProcessing || !isSelectable}
                                />
                              </td>
                              <td className={`p-3 font-medium ${!isSelectable ? 'text-muted-foreground' : ''}`}>
                                {product["Product Name"]}
                              </td>
                              <td className={`p-3 font-mono text-sm ${!isSelectable ? 'text-muted-foreground' : ''}`}>
                                {product.PartNumber}
                              </td>
                              <td className={`p-3 font-mono text-sm ${!isSelectable ? 'text-muted-foreground' : ''}`}>
                                {product.Barcode || <span className="text-muted-foreground">-</span>}
                              </td>
                              <td className="p-3">
                                {product.SerialNumber ? (
                                  <Badge variant="secondary" className="bg-green-50 text-green-700">
                                    {product.SerialNumber}
                                  </Badge>
                                ) : (
                                  <span className="text-muted-foreground">-</span>
                                )}
                              </td>
                              <td className="p-3 text-center">
                                <Badge 
                                  variant="default"
                                  className="bg-purple-100 text-purple-800"
                                >
                                  {product.IndentQty}
                                </Badge>
                              </td>
                              <td className={`p-3 font-medium ${!isSelectable ? 'text-muted-foreground' : ''}`}>
                                ₹{product.UnitPrice.toLocaleString()}
                              </td>
                              <td className={`p-3 font-bold ${!isSelectable ? 'text-muted-foreground' : 'text-green-600'}`}>
                                ₹{product.Total.toLocaleString()}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Action Buttons - Always visible at bottom */}
                <div className="flex-shrink-0 px-6 py-4 border-t bg-white">
                  <div className="flex justify-end space-x-4">
                    <Button
                      variant="outline"
                      size="lg"
                      onClick={() => setIsDialogOpen(false)}
                      disabled={isProcessing}
                      className="shadow-md hover:shadow-lg transition-all duration-200"
                    >
                      Cancel
                    </Button>
                    {selectedProducts.length > 0 && (
                      <>
                        <PrivilegeWrapper requiredPrivilege={['Reject Inventory', 'Reject Invnetory']}>
                          <Button
                            variant="destructive"
                            size="lg"
                            onClick={handleReject}
                            disabled={isProcessing}
                            className="shadow-md hover:shadow-lg transition-all duration-200"
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            {isProcessing ? 'Processing...' : `Reject (${selectedProducts.length})`}
                          </Button>
                        </PrivilegeWrapper>
                        <PrivilegeWrapper requiredPrivilege={['Accept Inventory', 'Accept Invnetory']}>
                          <Button
                            variant="default"
                            size="lg"
                            onClick={handleAccept}
                            disabled={isProcessing}
                            className="shadow-md hover:shadow-lg transition-all duration-200 bg-green-600 hover:bg-green-700"
                          >
                            <CheckCircle className="w-4 h-4 mr-2" />
                            {isProcessing ? 'Processing...' : `Accept (${selectedProducts.length})`}
                          </Button>
                        </PrivilegeWrapper>
                      </>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>


      {/* Success Dialog */}
      <Dialog open={showSuccessDialog} onOpenChange={setShowSuccessDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center text-green-600">
              <CheckCircle className="w-6 h-6 mr-2" />
              Success!
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-foreground">{successMessage}</p>
          </div>
          <div className="flex justify-end">
            <Button 
              onClick={() => setShowSuccessDialog(false)}
              className="bg-green-600 hover:bg-green-700"
            >
              OK
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Error Dialog */}
      <Dialog open={showErrorDialog} onOpenChange={setShowErrorDialog}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center text-red-600">
              <AlertCircle className="w-6 h-6 mr-2" />
              Error
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p className="text-foreground">{errorMessage}</p>
          </div>
          <div className="flex justify-end">
            <Button 
              onClick={() => setShowErrorDialog(false)}
              variant="destructive"
            >
              OK
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AcceptInventory;
