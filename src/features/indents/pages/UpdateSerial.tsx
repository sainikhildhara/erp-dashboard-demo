import { Button } from "@/shared/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/shared/components/ui/card";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/shared/components/ui/select";
import { Calendar } from "@/shared/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/shared/components/ui/popover";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/shared/components/ui/table";
import { Checkbox } from "@/shared/components/ui/checkbox";
import { ArrowLeft, CalendarIcon, Plus, Trash2, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useState } from "react";
import { format } from "date-fns";
import { cn } from "@/shared/lib/utils";

interface SerialItem {
  id: number;
  partNumber: string;
  spInclGST: string;
  batchNumber: string;
  mfgDate: Date | undefined;
  expiryDays: string;
  location: string;
  status: string;
}

const UpdateSerial = () => {
  const [partNumber, setPartNumber] = useState("");
  const [spInclGST, setSpInclGST] = useState("");
  const [batchNumber, setBatchNumber] = useState("");
  const [mfgDate, setMfgDate] = useState<Date>();
  const [expiryDays, setExpiryDays] = useState("");
  const [location, setLocation] = useState("");
  const [serialItems, setSerialItems] = useState<SerialItem[]>([]);
  const [selectedItems, setSelectedItems] = useState<number[]>([]);

  const handleAdd = () => {
    if (!partNumber || !spInclGST || !batchNumber || !mfgDate || !expiryDays || !location) {
      return;
    }

    const newItem: SerialItem = {
      id: Date.now(),
      partNumber,
      spInclGST,
      batchNumber,
      mfgDate,
      expiryDays,
      location,
      status: "Active"
    };

    setSerialItems(prev => [...prev, newItem]);
    
    // Reset form
    setPartNumber("");
    setSpInclGST("");
    setBatchNumber("");
    setMfgDate(undefined);
    setExpiryDays("");
    setLocation("");
  };

  const handleSelectItem = (itemId: number) => {
    setSelectedItems(prev => 
      prev.includes(itemId) 
        ? prev.filter(id => id !== itemId)
        : [...prev, itemId]
    );
  };

  const handleSelectAll = () => {
    if (selectedItems.length === serialItems.length) {
      setSelectedItems([]);
    } else {
      setSelectedItems(serialItems.map(item => item.id));
    }
  };

  const handleDelete = () => {
    setSerialItems(prev => prev.filter(item => !selectedItems.includes(item.id)));
    setSelectedItems([]);
  };

  const handleExpiryDaysChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (/^\d*$/.test(value)) {
      setExpiryDays(value);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-primary shadow-lg">
        <div className="container mx-auto px-4 sm:px-6 py-4 sm:py-6">
          <div className="flex items-center space-x-4">
            <Link to="/products">
              <Button variant="ghost" size="sm" className="text-primary-foreground hover:bg-primary-foreground/10">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-primary-foreground">
                Update Serial
              </h1>
              <p className="text-primary-foreground/80 text-sm">
                Add serial number information for products
              </p>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="bg-canvas min-h-[calc(100vh-200px)]">
        <div className="container mx-auto px-4 sm:px-6 py-8 max-w-6xl">
          {/* Form Card */}
          <Card className="mb-8">
            <CardHeader>
              <CardTitle>Serial Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="partNumber">Part Number</Label>
                  <Input
                    id="partNumber"
                    value={partNumber}
                    onChange={(e) => setPartNumber(e.target.value)}
                    placeholder="Enter part number"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="spInclGST">SP Incl GST</Label>
                  <Input
                    id="spInclGST"
                    value={spInclGST}
                    onChange={(e) => setSpInclGST(e.target.value)}
                    placeholder="Enter selling price"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="batchNumber">Batch Number</Label>
                  <Input
                    id="batchNumber"
                    value={batchNumber}
                    onChange={(e) => setBatchNumber(e.target.value)}
                    placeholder="Enter batch number"
                  />
                </div>

                <div className="space-y-2">
                  <Label>Manufacturing Date</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        className={cn(
                          "w-full justify-start text-left font-normal",
                          !mfgDate && "text-hint"
                        )}
                      >
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {mfgDate ? format(mfgDate, "PPP") : <span>Pick a date</span>}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={mfgDate}
                        onSelect={setMfgDate}
                        initialFocus
                        className={cn("p-3 pointer-events-auto")}
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="expiryDays">Expiry Days</Label>
                  <Input
                    id="expiryDays"
                    value={expiryDays}
                    onChange={handleExpiryDaysChange}
                    placeholder="Enter expiry days"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="location">Location</Label>
                  <Select value={location} onValueChange={setLocation}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select location" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="warehouse-a">Warehouse A</SelectItem>
                      <SelectItem value="warehouse-b">Warehouse B</SelectItem>
                      <SelectItem value="store-1">Store 1</SelectItem>
                      <SelectItem value="store-2">Store 2</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex justify-center pt-4">
                <Button 
                  onClick={handleAdd}
                  size="lg"
                  className="flex items-center gap-2"
                >
                  <Plus className="w-5 h-5" />
                  Add
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Serial Items Table */}
          <Card>
            <CardHeader>
              <CardTitle>Serial Items</CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-12">
                        <Checkbox 
                          checked={selectedItems.length === serialItems.length && serialItems.length > 0}
                          onCheckedChange={handleSelectAll}
                        />
                      </TableHead>
                      <TableHead className="min-w-[150px]">Part Number</TableHead>
                      <TableHead className="min-w-[120px]">SP Incl GST</TableHead>
                      <TableHead className="min-w-[140px]">Batch Number</TableHead>
                      <TableHead className="min-w-[120px]">Mfg Date</TableHead>
                      <TableHead className="min-w-[120px]">Expiry Days</TableHead>
                      <TableHead className="min-w-[120px]">Location</TableHead>
                      <TableHead className="min-w-[100px]">Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {serialItems.length > 0 ? (
                      serialItems.map((item) => (
                        <TableRow 
                          key={item.id}
                          className={selectedItems.includes(item.id) ? "bg-secondary/50" : ""}
                        >
                          <TableCell>
                            <Checkbox 
                              checked={selectedItems.includes(item.id)}
                              onCheckedChange={() => handleSelectItem(item.id)}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{item.partNumber}</TableCell>
                          <TableCell>₹{item.spInclGST}</TableCell>
                          <TableCell>{item.batchNumber}</TableCell>
                          <TableCell>
                            {item.mfgDate ? format(item.mfgDate, "dd/MM/yyyy") : "N/A"}
                          </TableCell>
                          <TableCell>{item.expiryDays}</TableCell>
                          <TableCell className="capitalize">{item.location.replace("-", " ")}</TableCell>
                          <TableCell>
                            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-secondary text-secondary-foreground">
                              {item.status}
                            </span>
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell colSpan={8} className="h-24 text-center">
                          <div className="flex flex-col items-center justify-center space-y-4">
                            <Plus className="w-12 h-12 text-hint" />
                            <p className="text-hint text-lg">No serial items added yet</p>
                            <p className="text-hint text-sm">Add items using the form above</p>
                          </div>
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Action Buttons */}
          <Card className="mt-6">
            <CardContent className="p-6">
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Button 
                  variant="destructive" 
                  size="lg"
                  onClick={handleDelete}
                  disabled={selectedItems.length === 0}
                  className="flex items-center gap-2"
                >
                  <Trash2 className="w-5 h-5" />
                  Delete {selectedItems.length > 0 && `(${selectedItems.length})`}
                </Button>
                <Link to="/products">
                  <Button 
                    variant="outline" 
                    size="lg"
                    className="flex items-center gap-2 w-full sm:w-auto"
                  >
                    <X className="w-5 h-5" />
                    Close
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
};

export default UpdateSerial;