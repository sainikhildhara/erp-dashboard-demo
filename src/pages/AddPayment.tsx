import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { ArrowLeft, CreditCard, Save } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";

const AddPayment = () => {
  const [formData, setFormData] = useState({
    company: "",
    paymentAmount: "",
    paymentDate: "",
    paymentReference: "",
    paymentTypes: {
      cash: false,
      card: false,
      wallet: false,
      cheque: false,
      bankTransfer: false
    },
    bankName: "",
    accountNo: ""
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  const handlePaymentTypeChange = (type: string, checked: boolean) => {
    setFormData(prev => ({
      ...prev,
      paymentTypes: {
        ...prev.paymentTypes,
        [type]: checked
      }
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    console.log("Creating payment:", formData);
    // Add your form submission logic here
  };

  const companies = [
    "TechCorp Electronics", "Global Components Ltd", "Precision Parts Co",
    "Electronics Solutions", "Component Hub", "Tech Supplies Inc"
  ];

  const selectedPaymentTypes = Object.entries(formData.paymentTypes)
    .filter(([_, checked]) => checked)
    .map(([type]) => type);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-gradient-to-r from-primary to-primary/90 shadow-xl">
        <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <Link to="/supplier-invoices/1">
              <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10 backdrop-blur-sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
                Add Payment
              </h1>
              <p className="text-primary-foreground/80 text-sm">
                Record a new payment for the supplier
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-4 sm:px-6 py-8 max-w-4xl">
          <Card className="shadow-xl border-0 bg-white/50 backdrop-blur-sm">
            <CardHeader className="text-center pb-8">
              <div className="mx-auto w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mb-4">
                <CreditCard className="w-8 h-8 text-primary" />
              </div>
              <CardTitle className="text-2xl font-bold text-foreground">
                Payment Information
              </CardTitle>
              <p className="text-hint mt-2">
                Fill in the details below to record a new payment
              </p>
            </CardHeader>
            
            <CardContent className="p-8">
              <form onSubmit={handleSubmit} className="space-y-6">
                {/* Basic Information */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border/50 pb-2">
                    Basic Information
                  </h3>
                  
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="company" className="text-sm font-medium">
                        Select Company *
                      </Label>
                      <Select value={formData.company} onValueChange={(value) => handleInputChange("company", value)}>
                        <SelectTrigger className="h-12 shadow-sm">
                          <SelectValue placeholder="Select company" />
                        </SelectTrigger>
                        <SelectContent>
                          {companies.map((company) => (
                            <SelectItem key={company} value={company}>
                              {company}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="paymentAmount" className="text-sm font-medium">
                          Payment Amount *
                        </Label>
                        <Input
                          id="paymentAmount"
                          type="number"
                          placeholder="Enter payment amount"
                          value={formData.paymentAmount}
                          onChange={(e) => handleInputChange("paymentAmount", e.target.value)}
                          className="h-12 shadow-sm"
                          required
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="paymentDate" className="text-sm font-medium">
                          Payment Date *
                        </Label>
                        <Input
                          id="paymentDate"
                          type="date"
                          value={formData.paymentDate}
                          onChange={(e) => handleInputChange("paymentDate", e.target.value)}
                          className="h-12 shadow-sm"
                          required
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="paymentReference" className="text-sm font-medium">
                        Payment Reference *
                      </Label>
                      <Input
                        id="paymentReference"
                        placeholder="Enter payment reference"
                        value={formData.paymentReference}
                        onChange={(e) => handleInputChange("paymentReference", e.target.value)}
                        className="h-12 shadow-sm"
                        required
                      />
                    </div>
                  </div>
                </div>

                {/* Payment Type */}
                <div className="space-y-4">
                  <h3 className="text-lg font-semibold text-foreground border-b border-border/50 pb-2">
                    Payment Type *
                  </h3>
                  
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="cash"
                        checked={formData.paymentTypes.cash}
                        onCheckedChange={(checked) => handlePaymentTypeChange("cash", checked as boolean)}
                      />
                      <Label htmlFor="cash" className="text-sm font-medium cursor-pointer">
                        Cash
                      </Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="card"
                        checked={formData.paymentTypes.card}
                        onCheckedChange={(checked) => handlePaymentTypeChange("card", checked as boolean)}
                      />
                      <Label htmlFor="card" className="text-sm font-medium cursor-pointer">
                        Card
                      </Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="wallet"
                        checked={formData.paymentTypes.wallet}
                        onCheckedChange={(checked) => handlePaymentTypeChange("wallet", checked as boolean)}
                      />
                      <Label htmlFor="wallet" className="text-sm font-medium cursor-pointer">
                        Wallet
                      </Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="cheque"
                        checked={formData.paymentTypes.cheque}
                        onCheckedChange={(checked) => handlePaymentTypeChange("cheque", checked as boolean)}
                      />
                      <Label htmlFor="cheque" className="text-sm font-medium cursor-pointer">
                        Cheque
                      </Label>
                    </div>
                    
                    <div className="flex items-center space-x-2">
                      <Checkbox 
                        id="bankTransfer"
                        checked={formData.paymentTypes.bankTransfer}
                        onCheckedChange={(checked) => handlePaymentTypeChange("bankTransfer", checked as boolean)}
                      />
                      <Label htmlFor="bankTransfer" className="text-sm font-medium cursor-pointer">
                        Bank Transfer
                      </Label>
                    </div>
                  </div>
                  
                  {selectedPaymentTypes.length === 0 && (
                    <p className="text-sm text-red-600">Please select at least one payment type</p>
                  )}
                </div>

                {/* Bank Information */}
                {(formData.paymentTypes.cheque || formData.paymentTypes.bankTransfer) && (
                  <div className="space-y-4">
                    <h3 className="text-lg font-semibold text-foreground border-b border-border/50 pb-2">
                      Bank Information
                    </h3>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2">
                        <Label htmlFor="bankName" className="text-sm font-medium">
                          Bank Name
                        </Label>
                        <Input
                          id="bankName"
                          placeholder="Enter bank name"
                          value={formData.bankName}
                          onChange={(e) => handleInputChange("bankName", e.target.value)}
                          className="h-12 shadow-sm"
                        />
                      </div>
                      
                      <div className="space-y-2">
                        <Label htmlFor="accountNo" className="text-sm font-medium">
                          A/C No.
                        </Label>
                        <Input
                          id="accountNo"
                          placeholder="Enter account number"
                          value={formData.accountNo}
                          onChange={(e) => handleInputChange("accountNo", e.target.value)}
                          className="h-12 shadow-sm"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex flex-col sm:flex-row gap-4 pt-6 border-t border-border/50">
                  <Link to="/supplier-invoices/1" className="w-full sm:w-auto">
                    <Button 
                      variant="outline" 
                      size="lg" 
                      className="w-full sm:w-auto h-12 shadow-sm"
                    >
                      Cancel
                    </Button>
                  </Link>
                  <Button 
                    type="submit" 
                    variant="hero" 
                    size="lg" 
                    disabled={selectedPaymentTypes.length === 0}
                    className="w-full sm:w-auto h-12 shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50"
                  >
                    <Save className="w-5 h-5 mr-2" />
                    Create Payment
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default AddPayment; 