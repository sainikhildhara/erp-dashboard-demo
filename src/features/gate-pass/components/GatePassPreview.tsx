/**
 * Gate Pass Preview Component
 * 
 * Displays gate pass preview in the exact format provided by the user
 * Supports both External and Internal gate pass types
 */

import React from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/shared/components/ui/dialog';
import { Button } from '@/shared/components/ui/button';
import { Printer, Download, X } from 'lucide-react';

interface ProductDetail {
  ProductID?: number;
  ProductName?: string;
  PartNumber?: string;
  SerialNumber?: string;
  HSNCode?: string | null;
  Quantity?: number;
  Barcode?: string;
}

interface OriginDetails {
  Name?: string;
  Locality?: string;
  Company?: string;
  State?: string;
  Phone?: string;
  GSTIN?: string;
  Email?: string;
  BillingAddress?: string;
}

interface ShippingDetails {
  Name?: string;
  Locality?: string;
  Company?: string;
  State?: string;
  Phone?: string;
  GSTIN?: string;
  Email?: string;
  BillingAddress?: string;
}

interface GatePassData {
  GatePassID?: number;
  GatePassNo?: string;
  GatePassDate?: string;
  GatePassType?: string;
  NonReturnable?: boolean;
  CreatedBy?: string;
  CreatedDate?: string;
  FromProject?: string;
  ToProject?: string;
  EmployeeName?: string | null;
  EmployeeID?: string | null;
  Purpose?: string | null;
  AuthorizedBy?: string | null;
  Remarks?: string | null;
  CarriedBy?: string | null;
  carriedby?: string | null; // API returns lowercase
  IndentCreatedBy?: string | null;
  TransfersCreatedBy?: string | null;
  OriginDetails?: OriginDetails;
  ShippingDetails?: ShippingDetails;
  ProductDetails?: ProductDetail[];
}

interface GatePassPreviewProps {
  gatePass: GatePassData | null;
  isOpen: boolean;
  onClose: () => void;
}

const GatePassPreview: React.FC<GatePassPreviewProps> = ({ gatePass, isOpen, onClose }) => {
  if (!gatePass) return null;

  const formatDate = (dateString: string | undefined) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      return date.toLocaleDateString('en-GB'); // DD/MM/YYYY format
    } catch {
      return dateString;
    }
  };

  const formatDateAndTime = (dateString: string | undefined, timeString: string | undefined) => {
    if (!dateString) return '';
    try {
      const date = new Date(dateString);
      const dateStr = date.toLocaleDateString('en-GB'); // DD/MM/YYYY format
      
      // Use CreatedDate for time if available, otherwise extract time from dateString
      let timeStr = '';
      if (timeString) {
        try {
          const timeDate = new Date(timeString);
          timeStr = timeDate.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
          });
        } catch {
          // If timeString parsing fails, extract time from dateString
          timeStr = date.toLocaleTimeString('en-US', { 
            hour: '2-digit', 
            minute: '2-digit',
            hour12: true 
          });
        }
      } else {
        // Extract time from dateString
        timeStr = date.toLocaleTimeString('en-US', { 
          hour: '2-digit', 
          minute: '2-digit',
          hour12: true 
        });
      }
      
      return `${dateStr} ${timeStr}`;
    } catch {
      return dateString;
    }
  };

  const isExternal = gatePass.GatePassType === 'External';
  const isReturnable = !gatePass.NonReturnable;

  const handlePrint = () => {
    // Create a clean print window without browser headers/footers
    const printContent = document.getElementById('gate-pass-content');
    if (printContent) {
      const printWindow = window.open('', '_blank', 'width=800,height=600');
      if (printWindow) {
        printWindow.document.write(`
          <!DOCTYPE html>
          <html>
            <head>
              <title>Gate Pass - ${gatePass.GatePassNo}</title>
              <style>
                @page {
                  margin: 0.3in;
                  size: A4;
                }
                * {
                  margin: 0;
                  padding: 0;
                  box-sizing: border-box;
                }
                body {
                  font-family: Arial, sans-serif;
                  margin: 0;
                  padding: 0;
                  background: white;
                  color: black;
                  -webkit-print-color-adjust: exact;
                  color-adjust: exact;
                }
                .gate-pass-container {
                  max-width: 100%;
                  margin: 0;
                  background: white;
                  padding: 20px;
                  display: flex;
                  flex-direction: column;
                  min-height: 100vh;
                }
                .header { margin-bottom: 15px; }
                .company-logo { font-size: 24px; font-weight: bold; color: #2563eb; margin-bottom: 10px; }
                .company-name { font-size: 18px; font-weight: bold; margin-bottom: 5px; }
                .contact-info { font-size: 12px; color: #666; margin-bottom: 20px; }
                .document-title { font-size: 20px; font-weight: bold; margin-bottom: 30px; }
                .gate-pass-details { margin-bottom: 15px; }
                .details-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; border: 1px solid #000; }
                .details-table td { padding: 8px; border: 1px solid #000; }
                .details-table .label { font-weight: bold; background-color: #f5f5f5; }
                .origin-shipping { display: flex; gap: 20px; margin-bottom: 15px; }
                .origin-shipping > div { flex: 1; }
                .section-title { font-weight: bold; margin-bottom: 8px; }
                .products-table { width: 100%; border-collapse: collapse; margin-bottom: 15px; border: 1px solid #000; }
                .products-table th, .products-table td { padding: 8px; border: 1px solid #000; text-align: left; }
                .products-table th { background-color: #f5f5f5; font-weight: bold; }
                .notes { margin-bottom: 15px; }
                .notes-title { font-weight: bold; margin-bottom: 8px; }
                .signatures { 
                  margin-top: auto; 
                  margin-bottom: 20px; 
                  page-break-inside: avoid;
                  break-inside: avoid;
                }
                .signature-section { text-align: center; }
                .signature-line { border-bottom: 1px solid #000; width: 150px; margin: 10px 0; height: 20px; }
                .footer { text-align: center; font-size: 12px; color: #666; }
                @media print {
                  body { margin: 0; padding: 0; }
                  .gate-pass-container { 
                    box-shadow: none;
                    display: flex !important;
                    flex-direction: column !important;
                  }
                  .signatures {
                    page-break-inside: avoid !important;
                    break-inside: avoid !important;
                    margin-top: auto !important;
                  }
                  * { -webkit-print-color-adjust: exact; color-adjust: exact; }
                }
              </style>
            </head>
            <body>
              ${printContent.innerHTML}
            </body>
          </html>
        `);
        printWindow.document.close();
        
        // Wait for content to load, then print
        printWindow.onload = function() {
          setTimeout(() => {
            printWindow.focus();
            printWindow.print();
          }, 500);
        };
      }
    }
  };

  return (
    <>
      {/* Print-specific styles */}
      <style>
        {`
          @media print {
            @page {
              margin: 0.5in !important;
              size: A4 !important;
            }
            body {
              margin: 0 !important;
              padding: 0 !important;
              -webkit-print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
            .print-hidden {
              display: none !important;
            }
            .gate-pass-container {
              box-shadow: none !important;
              border: none !important;
              margin: 0 !important;
              padding: 20px !important;
              display: flex !important;
              flex-direction: column !important;
            }
            .signatures {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
              margin-top: auto !important;
              margin-bottom: 20px !important;
            }
            * {
              -webkit-print-color-adjust: exact !important;
              color-adjust: exact !important;
            }
          }
        `}
      </style>
      
      <Dialog open={isOpen} onOpenChange={onClose}>
        <DialogContent className="max-w-[210mm] max-h-[90vh] overflow-y-auto">
          <DialogHeader className="flex flex-row items-center justify-between print-hidden">
            <DialogTitle>Gate Pass Preview</DialogTitle>
            <div className="flex gap-2">
              <Button onClick={handlePrint} variant="outline" size="sm">
                <Printer className="w-4 h-4 mr-2" />
                Print
              </Button>
              <Button onClick={onClose} variant="outline" size="sm">
                <X className="w-4 h-4" />
              </Button>
            </div>
          </DialogHeader>
        
        <div 
          id="gate-pass-content" 
          className="gate-pass-container"
          style={{
            width: '210mm',
            minHeight: '297mm',
            margin: '0 auto',
            backgroundColor: 'white',
            fontFamily: 'Arial, sans-serif',
            padding: '20px',
            border: '1px solid #ccc',
            borderRadius: '8px',
            boxSizing: 'border-box',
            display: 'flex',
            flexDirection: 'column'
          }}
        >
          {/* Header */}
          <div 
            className="header"
            style={{
              marginBottom: '15px'
            }}
          >
            {/* Company Logo at top left */}
            <div 
              style={{
                display: 'inline-block',
                marginTop: '-40px',
                marginBottom: '-20px',
                marginRight: '-60px',
                marginLeft: '0',
                padding: '0',
                lineHeight: '0'
              }}
            >
              {/* Company Logo */}
              <img 
                src="/erp-gp-preview.svg" 
                alt="ERP Logo" 
                style={{
                  width: '160px',
                  height: '160px',
                  objectFit: 'contain',
                  margin: '0',
                  padding: '0',
                  display: 'block',
                  visibility: 'visible',
                  opacity: 1
                }}
                onLoad={() => {
                  console.log('Logo loaded successfully: /erp-gp-preview.svg');
                }}
                onError={(e) => {
                  console.error('Failed to load logo at /erp-gp-preview.svg');
                  e.currentTarget.onerror = null; // Prevent infinite loop
                }}
              />
            </div>
            
            {/* Company Name and Contact Details at center */}
            <div 
              style={{
                textAlign: 'center',
                marginBottom: '15px'
              }}
            >
              <div 
                style={{
                  fontSize: '32px',
                  fontWeight: 'bold',
                  marginBottom: '5px',
                  color: '#000'
                }}
              >
                Enterprise Inventory ERP (Demo)
              </div>
              <div 
                style={{
                  fontSize: '16px',
                  color: '#666',
                  marginBottom: '3px',
                  lineHeight: '1.2'
                }}
              >
                Email: info@example.com | Website: https://www.example.com
              </div>
              <div 
                style={{
                  fontSize: '16px',
                  color: '#666',
                  marginBottom: '10px',
                  lineHeight: '1.2'
                }}
              >
                5th Floor, DGS Prime, near CSR Building, Siddhi Vinayak Nagar, Madhapur, Hyderabad, Telangana 500081
              </div>
            </div>
            
            {/* Document Title */}
            <div 
              className="document-title"
              style={{
                fontSize: '22px',
                fontWeight: 'bold',
                marginBottom: '15px',
                color: '#000',
                letterSpacing: '0.5px',
                textAlign: 'center'
              }}
            >
              GATEPASS ({isExternal ? 'Outward' : 'Internal'} - {isReturnable ? 'Returnable' : 'Non-Returnable'})
            </div>
          </div>

          {/* Gate Pass Details */}
          <div 
            className="gate-pass-details"
            style={{ marginBottom: '15px' }}
          >
            <table 
              className="details-table"
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                marginBottom: '20px',
                border: '1px solid #000',
                fontSize: '14px'
              }}
            >
              <tbody>
                <tr>
                  <td 
                    className="label"
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      fontWeight: 'bold',
                      backgroundColor: '#f8f9fa',
                      width: '25%',
                      fontSize: '14px'
                    }}
                  >
                    Gate Pass Number:
                  </td>
                  <td 
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      width: '25%',
                      fontSize: '14px'
                    }}
                  >
                    {gatePass.GatePassNo || '-'}
                  </td>
                  <td 
                    className="label"
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      fontWeight: 'bold',
                      backgroundColor: '#f8f9fa',
                      width: '25%',
                      fontSize: '14px'
                    }}
                  >
                    Gate Pass Date & Time:
                  </td>
                  <td 
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      width: '25%',
                      fontSize: '14px'
                    }}
                  >
                    {formatDateAndTime(gatePass.GatePassDate, gatePass.CreatedDate)}
                  </td>
                </tr>
                <tr>
                  <td 
                    className="label"
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      fontWeight: 'bold',
                      backgroundColor: '#f8f9fa',
                      fontSize: '14px'
                    }}
                  >
                    From Project:
                  </td>
                  <td 
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      fontSize: '14px'
                    }}
                  >
                    {gatePass.FromProject || '-'}
                  </td>
                  <td 
                    className="label"
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      fontWeight: 'bold',
                      backgroundColor: '#f8f9fa',
                      fontSize: '14px'
                    }}
                  >
                    To Project:
                  </td>
                  <td 
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      fontSize: '14px'
                    }}
                  >
                    {gatePass.ToProject || '-'}
                  </td>
                </tr>
              </tbody>
            </table>
            
            {/* Carried By field */}
            <div 
              style={{
                display: 'flex',
                alignItems: 'center',
                marginTop: '10px',
                marginBottom: '10px'
              }}
            >
              <div 
                style={{
                  fontWeight: 'bold',
                  fontSize: '14px',
                  marginRight: '10px',
                  minWidth: '120px'
                }}
              >
                Material Carried by:
              </div>
              <div 
                style={{
                  fontSize: '14px',
                  borderBottom: '1px solid #000',
                  flex: '1',
                  minWidth: '200px',
                  paddingBottom: '3px',
                  textAlign: (gatePass as any).carriedby || gatePass.CarriedBy ? 'left' : 'center'
                }}
              >
                {(gatePass as any).carriedby || gatePass.CarriedBy || '-'}
              </div>
            </div>
            
            {/* Indent Created By field */}
            <div 
              style={{
                display: 'flex',
                alignItems: 'center',
                marginTop: '10px',
                marginBottom: '10px'
              }}
            >
              <div 
                style={{
                  fontWeight: 'bold',
                  fontSize: '14px',
                  marginRight: '10px',
                  minWidth: '120px'
                }}
              >
                Indent Created By:
              </div>
              <div 
                style={{
                  fontSize: '14px',
                  borderBottom: '1px solid #000',
                  flex: '1',
                  minWidth: '200px',
                  paddingBottom: '3px',
                  textAlign: gatePass.IndentCreatedBy ? 'left' : 'center'
                }}
              >
                {gatePass.IndentCreatedBy || '-'}
              </div>
            </div>
            
            {/* Transfer Created By field */}
            <div 
              style={{
                display: 'flex',
                alignItems: 'center',
                marginTop: '10px',
                marginBottom: '10px'
              }}
            >
              <div 
                style={{
                  fontWeight: 'bold',
                  fontSize: '14px',
                  marginRight: '10px',
                  minWidth: '120px'
                }}
              >
                Transfer Created By:
              </div>
              <div 
                style={{
                  fontSize: '14px',
                  borderBottom: '1px solid #000',
                  flex: '1',
                  minWidth: '200px',
                  paddingBottom: '3px',
                  textAlign: gatePass.TransfersCreatedBy ? 'left' : 'center'
                }}
              >
                {gatePass.TransfersCreatedBy || '-'}
              </div>
            </div>
          </div>

          {/* Origin and Shipping Details (External only) */}
          {isExternal && (
            <div 
              className="origin-shipping"
              style={{
                display: 'flex',
                gap: '25px',
                marginBottom: '15px'
              }}
            >
              <div style={{ flex: 1 }}>
                <div 
                  className="section-title"
                  style={{
                    fontWeight: 'bold',
                    marginBottom: '8px',
                    fontSize: '16px',
                    color: '#000'
                  }}
                >
                  Origin Details
                </div>
                <table 
                  className="details-table"
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    border: '1px solid #000',
                    fontSize: '14px'
                  }}
                >
                  <tbody>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontWeight: 'bold',
                          backgroundColor: '#f8f9fa',
                          width: '35%',
                          fontSize: '14px'
                        }}
                      >
                        Name:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.OriginDetails?.Name || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          backgroundColor: '#f5f5f5'
                        }}
                      >
                        Company:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.OriginDetails?.Company || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          backgroundColor: '#f5f5f5'
                        }}
                      >
                        State:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.OriginDetails?.State || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          backgroundColor: '#f5f5f5'
                        }}
                      >
                        Phone:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.OriginDetails?.Phone || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          backgroundColor: '#f5f5f5'
                        }}
                      >
                        GSTIN:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.OriginDetails?.GSTIN || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          backgroundColor: '#f5f5f5'
                        }}
                      >
                        Email:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.OriginDetails?.Email || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          backgroundColor: '#f5f5f5'
                        }}
                      >
                        Address:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.OriginDetails?.BillingAddress || '-'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
              
              <div style={{ flex: 1 }}>
                <div 
                  className="section-title"
                  style={{
                    fontWeight: 'bold',
                    marginBottom: '8px',
                    fontSize: '16px',
                    color: '#000'
                  }}
                >
                  Shipping Details
                </div>
                <table 
                  className="details-table"
                  style={{
                    width: '100%',
                    borderCollapse: 'collapse',
                    border: '1px solid #000',
                    fontSize: '14px'
                  }}
                >
                  <tbody>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontWeight: 'bold',
                          backgroundColor: '#f8f9fa',
                          width: '35%',
                          fontSize: '14px'
                        }}
                      >
                        Name:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.ShippingDetails?.Name || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          backgroundColor: '#f5f5f5'
                        }}
                      >
                        Company:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.ShippingDetails?.Company || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          backgroundColor: '#f5f5f5'
                        }}
                      >
                        State:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.ShippingDetails?.State || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          backgroundColor: '#f5f5f5'
                        }}
                      >
                        Phone:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.ShippingDetails?.Phone || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          backgroundColor: '#f5f5f5'
                        }}
                      >
                        GSTIN:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.ShippingDetails?.GSTIN || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          backgroundColor: '#f5f5f5'
                        }}
                      >
                        Email:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.ShippingDetails?.Email || '-'}
                      </td>
                    </tr>
                    <tr>
                      <td 
                        className="label"
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px',
                          fontWeight: 'bold',
                          backgroundColor: '#f5f5f5'
                        }}
                      >
                        Address:
                      </td>
                      <td 
                        style={{
                          padding: '10px 12px',
                          border: '1px solid #000',
                          fontSize: '14px'
                        }}
                      >
                        {gatePass.ShippingDetails?.BillingAddress || '-'}
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Products */}
          <div>
            <div 
              className="section-title"
              style={{
                fontWeight: 'bold',
                marginBottom: '8px',
                fontSize: '16px',
                color: '#000'
              }}
            >
              Products
            </div>
            <table 
              className="products-table"
              style={{
                width: '100%',
                borderCollapse: 'collapse',
                marginBottom: '15px',
                border: '1px solid #000'
              }}
            >
              <thead>
                <tr>
                  <th 
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      backgroundColor: '#f8f9fa',
                      fontWeight: 'bold',
                      textAlign: 'left',
                      fontSize: '14px'
                    }}
                  >
                    Product Name
                  </th>
                  <th 
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      backgroundColor: '#f8f9fa',
                      fontWeight: 'bold',
                      textAlign: 'left',
                      fontSize: '14px'
                    }}
                  >
                    Part Number
                  </th>
                  <th 
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      backgroundColor: '#f8f9fa',
                      fontWeight: 'bold',
                      textAlign: 'left',
                      fontSize: '14px'
                    }}
                  >
                    Barcode
                  </th>
                  <th 
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      backgroundColor: '#f8f9fa',
                      fontWeight: 'bold',
                      textAlign: 'left',
                      fontSize: '14px'
                    }}
                  >
                    Quantity
                  </th>
                  <th 
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      backgroundColor: '#f8f9fa',
                      fontWeight: 'bold',
                      textAlign: 'left',
                      fontSize: '14px'
                    }}
                  >
                    Serial Number
                  </th>
                  <th 
                    style={{
                      padding: '10px 12px',
                      border: '1px solid #000',
                      backgroundColor: '#f8f9fa',
                      fontWeight: 'bold',
                      textAlign: 'left',
                      fontSize: '14px'
                    }}
                  >
                    HSN Code
                  </th>
                </tr>
              </thead>
              <tbody>
                {gatePass.ProductDetails?.map((product, index) => (
                  <tr key={index}>
                    <td 
                      style={{
                        padding: '10px 12px',
                        border: '1px solid #000',
                        textAlign: 'left',
                        fontSize: '14px'
                      }}
                    >
                      {product.ProductName || '-'}
                    </td>
                    <td 
                      style={{
                        padding: '10px 12px',
                        border: '1px solid #000',
                        textAlign: 'left',
                        fontSize: '14px'
                      }}
                    >
                      {product.PartNumber || '-'}
                    </td>
                    <td 
                      style={{
                        padding: '10px 12px',
                        border: '1px solid #000',
                        textAlign: 'left',
                        fontSize: '14px'
                      }}
                    >
                      {product.Barcode || '-'}
                    </td>
                    <td 
                      style={{
                        padding: '10px 12px',
                        border: '1px solid #000',
                        textAlign: 'left',
                        fontSize: '14px'
                      }}
                    >
                      {product.Quantity || '-'}
                    </td>
                    <td 
                      style={{
                        padding: '10px 12px',
                        border: '1px solid #000',
                        textAlign: 'left',
                        fontSize: '14px'
                      }}
                    >
                      {product.SerialNumber || '-'}
                    </td>
                    <td 
                      style={{
                        padding: '10px 12px',
                        border: '1px solid #000',
                        textAlign: 'left',
                        fontSize: '14px'
                      }}
                    >
                      {product.HSNCode && product.HSNCode.trim() !== '' ? product.HSNCode : '-'}
                    </td>
                  </tr>
                )) || (
                  <tr>
                    <td 
                      colSpan={6} 
                      style={{
                        padding: '8px',
                        border: '1px solid #000',
                        textAlign: 'center'
                      }}
                    >
                      No products found
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Spacer to push signatures to bottom */}
          <div style={{ flex: '1', minHeight: '50px' }}></div>

          {/* Signatures */}
          <div 
            className="signatures"
            style={{
              marginTop: 'auto',
              marginBottom: '20px',
              pageBreakBefore: 'auto',
              pageBreakInside: 'avoid',
              breakInside: 'avoid'
            }}
          >
            {/* Top row: For Enterprise Inventory ERP (Demo) on left, Received by on right */}
            <div 
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginBottom: '20px'
              }}
            >
              <div style={{ 
                fontSize: '13px',
                color: '#000'
              }}>
                For Enterprise Inventory ERP (Demo)
              </div>
              <div>
                <div style={{ 
                  fontSize: '13px',
                  color: '#000',
                  marginBottom: '5px'
                }}>
                  Received by
                </div>
              </div>
            </div>
            
            {/* Bottom row: Authorized Signatory on left, signature line on right */}
            <div 
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start'
              }}
            >
              <div style={{ 
                fontSize: '13px',
                color: '#000'
              }}>
                Authorized Signatory
              </div>
              <div style={{ 
                borderBottom: '1px solid #000',
                width: '150px',
                height: '20px',
                marginTop: '0px'
              }}></div>
            </div>
          </div>

        </div>
      </DialogContent>
    </Dialog>
    </>
  );
};

export default GatePassPreview;
