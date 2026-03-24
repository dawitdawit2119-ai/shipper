# Shipper Proof of Payment Implementation Guide

## Overview
This guide provides implementation details for the shipper-side frontend to upload and manage proof of payment documents for shipments/orders.

## API Integration

### Base Endpoint
```
POST /ship_items/documents/
```

### Request Headers
```
Authorization: Bearer <shipper_token>
Content-Type: multipart/form-data
```

### Request Body (FormData)
| Field | Type | Required | Description |
|-------|------|----------|-------------|
| ship_item_ids | number[] | Yes | Array of ship item IDs |
| document_type | string | Yes | Must be `"proof_of_payment"` |
| file | File | Yes | Image/PDF file (max 10MB) |
| container_id | number | No | Optional container ID |

### Supported File Formats
- **Images**: `.jpg`, `.jpeg`, `.png`
- **Documents**: `.pdf`
- **Max Size**: 10MB

## Frontend Implementation

### 1. File Upload Component

```typescript
// components/ProofOfPaymentUpload.tsx
import React, { useState } from 'react';
import { Upload, Button, message, Progress, Image, PDFViewer } from 'antd';
import { InboxOutlined } from '@ant-design/icons';
import type { UploadFile, UploadProps } from 'antd';

const { Dragger } = Upload;

interface ProofOfPaymentUploadProps {
  shipItemIds: number[];
  onSuccess?: (response: any) => void;
  onError?: (error: string) => void;
}

const ProofOfPaymentUpload: React.FC<ProofOfPaymentUploadProps> = ({
  shipItemIds,
  onSuccess,
  onError
}) => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const allowedTypes = [
    'image/jpeg',
    'image/jpg', 
    'image/png',
    'application/pdf'
  ];

  const validateFile = (file: File): boolean => {
    // Check file type
    if (!allowedTypes.includes(file.type)) {
      message.error('Only JPG, PNG, and PDF files are allowed');
      return false;
    }

    // Check file size (10MB)
    const isLt10M = file.size / 1024 / 1024 < 10;
    if (!isLt10M) {
      message.error('File must be smaller than 10MB');
      return false;
    }

    return true;
  };

  const handleUpload = async (file: File) => {
    if (!validateFile(file)) return;

    setUploading(true);
    setProgress(0);

    const formData = new FormData();
    formData.append('file', file);
    formData.append('document_type', 'proof_of_payment');
    
    // Add ship item IDs
    shipItemIds.forEach((id, index) => {
      formData.append(`ship_item_ids[${index}]`, id.toString());
    });

    try {
      const xhr = new XMLHttpRequest();
      
      // Progress tracking
      xhr.upload.addEventListener('progress', (e) => {
        if (e.lengthComputable) {
          const percentComplete = Math.round((e.loaded / e.total) * 100);
          setProgress(percentComplete);
        }
      });

      xhr.open('POST', '/api/ship_items/documents/');
      xhr.setRequestHeader('Authorization', `Bearer ${getAuthToken()}`);

      xhr.onload = () => {
        setUploading(false);
        if (xhr.status === 201) {
          const response = JSON.parse(xhr.responseText);
          message.success('Proof of payment uploaded successfully');
          onSuccess?.(response);
        } else {
          const error = JSON.parse(xhr.responseText);
          message.error(error.detail || 'Upload failed');
          onError?.(error.detail);
        }
      };

      xhr.onerror = () => {
        setUploading(false);
        message.error('Network error during upload');
        onError?.('Network error');
      };

      xhr.send(formData);

    } catch (error) {
      setUploading(false);
      message.error('Upload failed');
      onError?.('Upload failed');
    }
  };

  const uploadProps: UploadProps = {
    name: 'file',
    multiple: false,
    beforeUpload: () => false, // Prevent automatic upload
    onChange: (info) => {
      if (info.file.status === 'done') {
        handleUpload(info.file.originFileObj as File);
      }
    },
    onDrop: (e) => {
      console.log('Dropped files', e.dataTransfer.files);
    },
  };

  return (
    <div className="proof-of-payment-upload">
      <Dragger {...uploadProps}>
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">
          Click or drag proof of payment file to this area to upload
        </p>
        <p className="ant-upload-hint">
          Support for JPG, PNG, and PDF files. Maximum file size is 10MB.
        </p>
      </Dragger>

      {uploading && (
        <div style={{ marginTop: 16 }}>
          <Progress percent={progress} status="active" />
          <p>Uploading proof of payment...</p>
        </div>
      )}
    </div>
  );
};

export default ProofOfPaymentUpload;
```

### 2. File Preview Component

```typescript
// components/FilePreview.tsx
import React from 'react';
import { Modal, Image, Button } from 'antd';
import { DownloadOutlined, EyeOutlined } from '@ant-design/icons';

interface FilePreviewProps {
  visible: boolean;
  onClose: () => void;
  file: {
    id: number;
    file_path: string;
    file_ext: string;
    presigned_url: string;
    document_type: string;
    created_at: string;
  };
}

const FilePreview: React.FC<FilePreviewProps> = ({
  visible,
  onClose,
  file
}) => {
  const isImage = ['.jpg', '.jpeg', '.png'].includes(file.file_ext?.toLowerCase());
  const isPDF = file.file_ext?.toLowerCase() === '.pdf';

  const handleDownload = () => {
    const link = document.createElement('a');
    link.href = file.presigned_url;
    link.download = `proof_of_payment_${file.id}${file.file_ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <Modal
      title="Proof of Payment Preview"
      open={visible}
      onCancel={onClose}
      width={800}
      footer={[
        <Button key="download" icon={<DownloadOutlined />} onClick={handleDownload}>
          Download
        </Button>,
        <Button key="close" onClick={onClose}>
          Close
        </Button>
      ]}
    >
      <div style={{ textAlign: 'center' }}>
        {isImage && (
          <Image
            src={file.presigned_url}
            alt="Proof of Payment"
            style={{ maxWidth: '100%', maxHeight: '500px' }}
          />
        )}
        
        {isPDF && (
          <div>
            <iframe
              src={file.presigned_url}
              style={{ width: '100%', height: '500px', border: 'none' }}
              title="Proof of Payment PDF"
            />
          </div>
        )}
        
        <div style={{ marginTop: 16 }}>
          <p><strong>Document Type:</strong> {file.document_type}</p>
          <p><strong>Uploaded:</strong> {new Date(file.created_at).toLocaleString()}</p>
        </div>
      </div>
    </Modal>
  );
};

export default FilePreview;
```

### 3. Proof of Payment Management Component

```typescript
// components/ProofOfPaymentManager.tsx
import React, { useState, useEffect } from 'react';
import { Card, Button, Table, Tag, Space, message } from 'antd';
import { EyeOutlined, UploadOutlined } from '@ant-design/icons';
import ProofOfPaymentUpload from './ProofOfPaymentUpload';
import FilePreview from './FilePreview';

interface ShipItem {
  id: number;
  status: string;
  computed_price: number;
  currency: string;
}

interface ProofOfPaymentDocument {
  id: number;
  ship_item_id: number;
  document_type: string;
  file_path: string;
  file_ext: string;
  presigned_url: string;
  status: string;
  created_at: string;
}

const ProofOfPaymentManager: React.FC = () => {
  const [shipItems, setShipItems] = useState<ShipItem[]>([]);
  const [documents, setDocuments] = useState<ProofOfPaymentDocument[]>([]);
  const [selectedShipItems, setSelectedShipItems] = useState<number[]>([]);
  const [uploadModalVisible, setUploadModalVisible] = useState(false);
  const [previewModalVisible, setPreviewModalVisible] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<ProofOfPaymentDocument | null>(null);
  const [loading, setLoading] = useState(false);

  // Fetch ship items that need proof of payment
  useEffect(() => {
    fetchShipItems();
    fetchDocuments();
  }, []);

  const fetchShipItems = async () => {
    try {
      const response = await fetch('/api/ship_items/shipper', {
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`
        }
      });
      const data = await response.json();
      setShipItems(data.items || []);
    } catch (error) {
      message.error('Failed to fetch ship items');
    }
  };

  const fetchDocuments = async () => {
    try {
      const response = await fetch('/api/ship_items/documents/shipper', {
        headers: {
          'Authorization': `Bearer ${getAuthToken()}`
        }
      });
      const data = await response.json();
      setDocuments(data || []);
    } catch (error) {
      message.error('Failed to fetch documents');
    }
  };

  const handleUploadSuccess = () => {
    setUploadModalVisible(false);
    setSelectedShipItems([]);
    fetchDocuments();
    fetchShipItems();
  };

  const handlePreview = (document: ProofOfPaymentDocument) => {
    setSelectedDocument(document);
    setPreviewModalVisible(true);
  };

  const shipItemColumns = [
    {
      title: 'Ship Item ID',
      dataIndex: 'id',
      key: 'id',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'started' ? 'green' : 'orange'}>
          {status?.toUpperCase()}
        </Tag>
      ),
    },
    {
      title: 'Price',
      dataIndex: 'computed_price',
      key: 'computed_price',
      render: (price: number, record: ShipItem) => (
        `${price} ${record.currency}`
      ),
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record: ShipItem) => (
        <Button
          type="primary"
          size="small"
          onClick={() => setSelectedShipItems([record.id])}
        >
          Select
        </Button>
      ),
    },
  ];

  const documentColumns = [
    {
      title: 'Ship Item ID',
      dataIndex: 'ship_item_id',
      key: 'ship_item_id',
    },
    {
      title: 'Document Type',
      dataIndex: 'document_type',
      key: 'document_type',
      render: (type: string) => (
        <Tag color="blue">{type?.replace('_', ' ').toUpperCase()}</Tag>
      ),
    },
    {
      title: 'File Type',
      dataIndex: 'file_ext',
      key: 'file_ext',
    },
    {
      title: 'Status',
      dataIndex: 'status',
      key: 'status',
      render: (status: string) => (
        <Tag color={status === 'approved' ? 'green' : 'orange'}>
          {status?.toUpperCase()}
        </Tag>
      ),
    },
    {
      title: 'Uploaded',
      dataIndex: 'created_at',
      key: 'created_at',
      render: (date: string) => new Date(date).toLocaleDateString(),
    },
    {
      title: 'Action',
      key: 'action',
      render: (_, record: ProofOfPaymentDocument) => (
        <Button
          icon={<EyeOutlined />}
          onClick={() => handlePreview(record)}
        >
          Preview
        </Button>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card
        title="Proof of Payment Management"
        extra={
          <Button
            type="primary"
            icon={<UploadOutlined />}
            onClick={() => setUploadModalVisible(true)}
            disabled={selectedShipItems.length === 0}
          >
            Upload Proof of Payment
          </Button>
        }
      >
        <Tabs defaultActiveKey="shipItems">
          <TabPane tab="Ship Items" key="shipItems">
            <Table
              columns={shipItemColumns}
              dataSource={shipItems}
              rowKey="id"
              loading={loading}
              rowSelection={{
                selectedRowKeys: selectedShipItems,
                onChange: setSelectedShipItems,
              }}
            />
          </TabPane>
          
          <TabPane tab="Uploaded Documents" key="documents">
            <Table
              columns={documentColumns}
              dataSource={documents}
              rowKey="id"
              loading={loading}
            />
          </TabPane>
        </Tabs>
      </Card>

      {/* Upload Modal */}
      <Modal
        title="Upload Proof of Payment"
        open={uploadModalVisible}
        onCancel={() => setUploadModalVisible(false)}
        footer={null}
        width={600}
      >
        <ProofOfPaymentUpload
          shipItemIds={selectedShipItems}
          onSuccess={handleUploadSuccess}
        />
      </Modal>

      {/* Preview Modal */}
      <FilePreview
        visible={previewModalVisible}
        onClose={() => setPreviewModalVisible(false)}
        file={selectedDocument!}
      />
    </div>
  );
};

export default ProofOfPaymentManager;
```

## Error Handling

### Common Error Responses
```typescript
interface APIError {
  detail: string;
  code?: string;
}

// Example error handling
const handleAPIError = (error: APIError) => {
  switch (error.code) {
    case 'SHIP_ITEM_RESTRICTED_STATUS':
      message.error('Cannot upload document for this ship item status');
      break;
    case 'FORBIDDEN':
      message.error('You are not authorized to upload this document');
      break;
    default:
      message.error(error.detail || 'An error occurred');
  }
};
```

## Validation Rules

### File Validation
- **Allowed formats**: `.jpg`, `.jpeg`, `.png`, `.pdf`
- **Max file size**: 10MB
- **Content type validation**: Server validates both extension and MIME type

### Business Rules
- Only shippers can upload proof of payment
- Ship items must have status `STARTED`
- Shipments must have status `ACCEPTED_BY_SHIPPER`
- Multiple ship items can be covered by one proof of payment

## Testing

### Test Cases
1. **Valid Upload**: Upload JPG/PNG/PDF file for eligible ship items
2. **Invalid File Type**: Try uploading unsupported file formats
3. **File Size Limit**: Test with files > 10MB
4. **Permission Test**: Try uploading as non-shipper user
5. **Status Validation**: Try uploading for ship items with wrong status
6. **Multiple Items**: Upload proof for multiple ship items
7. **Preview Test**: Verify image and PDF preview functionality
8. **Download Test**: Verify file download functionality

### Mock API Response
```json
{
  "id": 123,
  "ship_item_id": 456,
  "ship_id": 789,
  "document_type": "proof_of_payment",
  "file_path": "uploads/uuid-filename.pdf",
  "presigned_url": "https://s3-presigned-url...",
  "status": "approved",
  "file_ext": ".pdf",
  "created_at": "2024-01-01T12:00:00Z",
  "updated_at": "2024-01-01T12:00:00Z"
}
```

## Security Considerations

1. **Authentication**: Always include valid bearer token
2. **Authorization**: Verify user is shipper before allowing upload
3. **File Validation**: Both client and server-side validation
4. **Secure URLs**: Use presigned URLs for file access
5. **Size Limits**: Enforce file size limits to prevent abuse

## Performance Optimizations

1. **Lazy Loading**: Load documents on-demand
2. **Caching**: Cache presigned URLs for short duration
3. **Compression**: Compress images before upload if needed
4. **Progress Tracking**: Show upload progress for better UX
5. **Retry Logic**: Implement retry mechanism for failed uploads

## Integration Checklist

- [ ] Implement file upload component
- [ ] Add file preview functionality
- [ ] Integrate with ship items API
- [ ] Add error handling
- [ ] Implement progress tracking
- [ ] Add file validation
- [ ] Test with different file formats
- [ ] Verify permissions and access control
- [ ] Add loading states
- [ ] Implement responsive design
- [ ] Add success/error notifications
- [ ] Test edge cases and error scenarios
