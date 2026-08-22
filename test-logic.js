const myRequests = [
  { fileId: "123", status: "Approved" },
  { fileId: "456", status: "Pending" }
];

const files = [
  { id: "123", name: "File A" },
  { id: "456", name: "File B" }
];

const getViewerButtonState = (fileId) => {
  const requests = myRequests.filter(r => r.fileId === fileId);
  if (requests.length === 0) return { status: 'none', label: 'Request Export' };
  
  const approved = requests.find(r => r.status === 'Approved');
  if (approved) return { status: 'Approved', label: 'Download Securely' };
  
  const pending = requests.find(r => r.status === 'Pending');
  if (pending) return { status: 'Pending', label: 'Approval Pending' };
  
  return { status: 'none', label: 'Request Export' };
};

files.forEach(f => {
  console.log(f.name, getViewerButtonState(f.id));
});
