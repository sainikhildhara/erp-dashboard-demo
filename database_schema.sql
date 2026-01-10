-- =============================================
-- Constelli Signals Suite Database Schema
-- SQL Server Database Creation Script
-- =============================================

USE master;
GO

-- Create the database if it doesn't exist
IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = 'ConstelliDB')
BEGIN
    CREATE DATABASE ConstelliDB;
END
GO

USE ConstelliDB;
GO

-- =============================================
-- Create Tables
-- =============================================

-- Users Table
CREATE TABLE Users (
    UserId INT IDENTITY(1,1) PRIMARY KEY,
    UserName NVARCHAR(100) NOT NULL,
    Password NVARCHAR(255) NOT NULL,
    EmailId NVARCHAR(255) NOT NULL UNIQUE,
    Location NVARCHAR(100),
    CompanyName NVARCHAR(100),
    RoleName NVARCHAR(50) NOT NULL,
    IsCustomer BIT DEFAULT 0,
    IsSupplier BIT DEFAULT 0,
    Supplier NVARCHAR(100),
    CreatedDate DATETIME2 DEFAULT GETDATE(),
    IsActive BIT DEFAULT 1
);

-- Roles Table
CREATE TABLE Roles (
    RoleId INT IDENTITY(1,1) PRIMARY KEY,
    RoleName NVARCHAR(50) NOT NULL UNIQUE,
    Description NVARCHAR(255),
    CreatedDate DATETIME2 DEFAULT GETDATE()
);

-- Projects Table
CREATE TABLE Projects (
    ProjectId INT IDENTITY(1,1) PRIMARY KEY,
    ProjectName NVARCHAR(100) NOT NULL,
    ProjectCode NVARCHAR(50) NOT NULL UNIQUE,
    ProjectType NVARCHAR(100),
    ProjectBudget DECIMAL(18,2),
    Address NVARCHAR(500),
    ContactPerson NVARCHAR(100),
    Phone NVARCHAR(20),
    Company NVARCHAR(100),
    CreatedDate DATETIME2 DEFAULT GETDATE(),
    IsActive BIT DEFAULT 1
);

-- Categories Table
CREATE TABLE Categories (
    CategoryId INT IDENTITY(1,1) PRIMARY KEY,
    CategoryName NVARCHAR(100) NOT NULL UNIQUE,
    Description NVARCHAR(255),
    CreatedDate DATETIME2 DEFAULT GETDATE()
);

-- Products Table
CREATE TABLE Products (
    ProductId INT IDENTITY(1,1) PRIMARY KEY,
    ProductName NVARCHAR(255) NOT NULL,
    PartNumber NVARCHAR(100),
    ComponentValue NVARCHAR(100),
    ComponentUnits NVARCHAR(50),
    BinLocation NVARCHAR(100),
    HSNCode NVARCHAR(20),
    PurchaseGST DECIMAL(5,2),
    CostOfPurchase DECIMAL(18,2),
    IsAsset BIT DEFAULT 0,
    IsConsumable BIT DEFAULT 0,
    HasSerialNumber BIT DEFAULT 0,
    CategoryId INT,
    ProjectId INT,
    OpeningStock INT DEFAULT 0,
    CreatedDate DATETIME2 DEFAULT GETDATE(),
    IsActive BIT DEFAULT 1,
    FOREIGN KEY (CategoryId) REFERENCES Categories(CategoryId),
    FOREIGN KEY (ProjectId) REFERENCES Projects(ProjectId)
);

-- Suppliers Table
CREATE TABLE Suppliers (
    SupplierId INT IDENTITY(1,1) PRIMARY KEY,
    SupplierName NVARCHAR(100) NOT NULL,
    ContactPerson NVARCHAR(100),
    Phone NVARCHAR(20),
    Email NVARCHAR(255),
    Address NVARCHAR(500),
    GSTNumber NVARCHAR(20),
    CreatedDate DATETIME2 DEFAULT GETDATE(),
    IsActive BIT DEFAULT 1
);

-- Invoices Table
CREATE TABLE Invoices (
    InvoiceId INT IDENTITY(1,1) PRIMARY KEY,
    Location NVARCHAR(100),
    Company NVARCHAR(100),
    InvoiceDate DATE,
    InvoiceNumber NVARCHAR(100) NOT NULL,
    PONumber NVARCHAR(100),
    TotalSGST DECIMAL(18,2),
    TotalCGST DECIMAL(18,2),
    TotalIGST DECIMAL(18,2),
    InvoiceAmount DECIMAL(18,2),
    TotalCESS DECIMAL(18,2),
    SupplierId INT,
    CreatedDate DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (SupplierId) REFERENCES Suppliers(SupplierId)
);

-- Indents Table
CREATE TABLE Indents (
    IndentId INT IDENTITY(1,1) PRIMARY KEY,
    IndentNumber NVARCHAR(100) NOT NULL UNIQUE,
    IndentType NVARCHAR(20) NOT NULL, -- 'asset' or 'consumable'
    IsInternal BIT DEFAULT 1,
    IsExternal BIT DEFAULT 0,
    Company NVARCHAR(100),
    Address NVARCHAR(500),
    ProjectId INT,
    Location NVARCHAR(100),
    Status NVARCHAR(20) DEFAULT 'Pending',
    CreatedBy INT,
    CreatedDate DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (ProjectId) REFERENCES Projects(ProjectId),
    FOREIGN KEY (CreatedBy) REFERENCES Users(UserId)
);

-- IndentItems Table
CREATE TABLE IndentItems (
    IndentItemId INT IDENTITY(1,1) PRIMARY KEY,
    IndentId INT NOT NULL,
    ProductId INT NOT NULL,
    RequestedQuantity INT NOT NULL,
    ApprovedQuantity INT,
    Status NVARCHAR(20) DEFAULT 'Pending',
    CreatedDate DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (IndentId) REFERENCES Indents(IndentId),
    FOREIGN KEY (ProductId) REFERENCES Products(ProductId)
);

-- Transfers Table
CREATE TABLE Transfers (
    TransferId INT IDENTITY(1,1) PRIMARY KEY,
    TransferNumber NVARCHAR(100) NOT NULL UNIQUE,
    SourceLocation NVARCHAR(100) NOT NULL,
    DestinationLocation NVARCHAR(100) NOT NULL,
    TransferDate DATE,
    Status NVARCHAR(20) DEFAULT 'Pending',
    CreatedBy INT,
    CreatedDate DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (CreatedBy) REFERENCES Users(UserId)
);

-- TransferItems Table
CREATE TABLE TransferItems (
    TransferItemId INT IDENTITY(1,1) PRIMARY KEY,
    TransferId INT NOT NULL,
    ProductId INT NOT NULL,
    Quantity INT NOT NULL,
    IndentNumber NVARCHAR(100),
    Status NVARCHAR(20) DEFAULT 'Pending',
    CreatedDate DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (TransferId) REFERENCES Transfers(TransferId),
    FOREIGN KEY (ProductId) REFERENCES Products(ProductId)
);

-- Inventory Table
CREATE TABLE Inventory (
    InventoryId INT IDENTITY(1,1) PRIMARY KEY,
    ProductId INT NOT NULL,
    Location NVARCHAR(100) NOT NULL,
    AvailableQuantity INT DEFAULT 0,
    PendingQuantity INT DEFAULT 0,
    LastUpdated DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (ProductId) REFERENCES Products(ProductId)
);

-- GatePasses Table
CREATE TABLE GatePasses (
    GatePassId INT IDENTITY(1,1) PRIMARY KEY,
    GatePassNumber NVARCHAR(100) NOT NULL UNIQUE,
    GatePassDate DATE,
    CarriedBy NVARCHAR(100),
    ProjectId INT,
    Number NVARCHAR(100),
    NotReturnable BIT DEFAULT 0,
    Status NVARCHAR(20) DEFAULT 'Active',
    CreatedBy INT,
    CreatedDate DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (ProjectId) REFERENCES Projects(ProjectId),
    FOREIGN KEY (CreatedBy) REFERENCES Users(UserId)
);

-- GatePassItems Table
CREATE TABLE GatePassItems (
    GatePassItemId INT IDENTITY(1,1) PRIMARY KEY,
    GatePassId INT NOT NULL,
    ProductId INT NOT NULL,
    Quantity INT NOT NULL,
    HSNCode NVARCHAR(20),
    SerialNumber NVARCHAR(100),
    CreatedDate DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (GatePassId) REFERENCES GatePasses(GatePassId),
    FOREIGN KEY (ProductId) REFERENCES Products(ProductId)
);

-- Acceptances Table
CREATE TABLE Acceptances (
    AcceptanceId INT IDENTITY(1,1) PRIMARY KEY,
    TransferId INT NOT NULL,
    ProductId INT NOT NULL,
    AcceptingQuantity INT DEFAULT 0,
    RejectingQuantity INT DEFAULT 0,
    AcceptedBy INT,
    AcceptedDate DATETIME2 DEFAULT GETDATE(),
    FOREIGN KEY (TransferId) REFERENCES Transfers(TransferId),
    FOREIGN KEY (ProductId) REFERENCES Products(ProductId),
    FOREIGN KEY (AcceptedBy) REFERENCES Users(UserId)
);

-- =============================================
-- Insert Default Data
-- =============================================

-- Insert default categories
INSERT INTO Categories (CategoryName, Description) VALUES
('Passive', 'Passive electronic components'),
('Active', 'Active electronic components'),
('Subsystems', 'Electronic subsystems and modules'),
('Others', 'Other miscellaneous components');

-- Insert default roles
INSERT INTO Roles (RoleName, Description) VALUES
('Administrator', 'Full system access'),
('Manager', 'Management level access'),
('Operator', 'Standard operator access'),
('Supplier', 'Supplier access'),
('Customer', 'Customer access'),
('Viewer', 'Read-only access');

-- Insert default projects
INSERT INTO Projects (ProjectName, ProjectCode, ProjectType, ProjectBudget, Address, ContactPerson, Phone, Company) VALUES
('Project Alpha', 'PRJ001', 'R&D', 50000.00, '123 Innovation Street', 'John Doe', '9876543210', 'Tech Corp'),
('Project Beta', 'PRJ002', 'Manufacturing', 75000.00, '456 Production Ave', 'Jane Smith', '9876543211', 'Tech Corp'),
('Main Warehouse', 'WH001', 'Storage', 25000.00, '789 Storage Road', 'Mike Johnson', '9876543212', 'Tech Corp'),
('R&D Laboratory', 'LAB001', 'Research', 100000.00, '321 Research Blvd', 'Sarah Wilson', '9876543213', 'Tech Corp');

-- =============================================
-- Create Indexes for Performance
-- =============================================

CREATE INDEX IX_Products_PartNumber ON Products(PartNumber);
CREATE INDEX IX_Products_CategoryId ON Products(CategoryId);
CREATE INDEX IX_Products_ProjectId ON Products(ProjectId);
CREATE INDEX IX_Indents_IndentNumber ON Indents(IndentNumber);
CREATE INDEX IX_Transfers_TransferNumber ON Transfers(TransferNumber);
CREATE INDEX IX_GatePasses_GatePassNumber ON GatePasses(GatePassNumber);
CREATE INDEX IX_Users_EmailId ON Users(EmailId);
CREATE INDEX IX_Projects_ProjectCode ON Projects(ProjectCode);

-- =============================================
-- Create Views for Common Queries
-- =============================================

-- View for Product Summary
CREATE VIEW vw_ProductSummary AS
SELECT 
    p.ProductId,
    p.ProductName,
    p.PartNumber,
    p.HSNCode,
    p.IsAsset,
    p.IsConsumable,
    c.CategoryName,
    pr.ProjectName,
    i.AvailableQuantity,
    i.PendingQuantity
FROM Products p
LEFT JOIN Categories c ON p.CategoryId = c.CategoryId
LEFT JOIN Projects pr ON p.ProjectId = pr.ProjectId
LEFT JOIN Inventory i ON p.ProductId = i.ProductId
WHERE p.IsActive = 1;

-- View for Transfer Summary
CREATE VIEW vw_TransferSummary AS
SELECT 
    t.TransferId,
    t.TransferNumber,
    t.SourceLocation,
    t.DestinationLocation,
    t.TransferDate,
    t.Status,
    u.UserName as CreatedBy,
    COUNT(ti.TransferItemId) as ItemCount
FROM Transfers t
LEFT JOIN Users u ON t.CreatedBy = u.UserId
LEFT JOIN TransferItems ti ON t.TransferId = ti.TransferId
GROUP BY t.TransferId, t.TransferNumber, t.SourceLocation, t.DestinationLocation, t.TransferDate, t.Status, u.UserName;

-- =============================================
-- Create Stored Procedures
-- =============================================

-- Stored Procedure to Get Products by Category
CREATE PROCEDURE sp_GetProductsByCategory
    @CategoryId INT
AS
BEGIN
    SELECT 
        p.*,
        c.CategoryName,
        pr.ProjectName,
        i.AvailableQuantity,
        i.PendingQuantity
    FROM Products p
    LEFT JOIN Categories c ON p.CategoryId = c.CategoryId
    LEFT JOIN Projects pr ON p.ProjectId = pr.ProjectId
    LEFT JOIN Inventory i ON p.ProductId = i.ProductId
    WHERE p.CategoryId = @CategoryId AND p.IsActive = 1
    ORDER BY p.ProductName;
END;

-- Stored Procedure to Create Transfer
CREATE PROCEDURE sp_CreateTransfer
    @TransferNumber NVARCHAR(100),
    @SourceLocation NVARCHAR(100),
    @DestinationLocation NVARCHAR(100),
    @TransferDate DATE,
    @CreatedBy INT
AS
BEGIN
    BEGIN TRY
        BEGIN TRANSACTION;
        
        INSERT INTO Transfers (TransferNumber, SourceLocation, DestinationLocation, TransferDate, CreatedBy)
        VALUES (@TransferNumber, @SourceLocation, @DestinationLocation, @TransferDate, @CreatedBy);
        
        COMMIT TRANSACTION;
        
        SELECT SCOPE_IDENTITY() as TransferId;
    END TRY
    BEGIN CATCH
        ROLLBACK TRANSACTION;
        THROW;
    END CATCH
END;

-- =============================================
-- Database Schema Creation Complete
-- =============================================

PRINT 'Constelli Signals Suite Database Schema created successfully!';
GO 