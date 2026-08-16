const sendSuccess = (res, data = null, message = 'Success', statusCode = 200, meta = null) => {
  const body = {
    success: true,
    message,
    data,
  };
  if (meta) body.meta = meta;
  return res.status(statusCode).json(body);
};

const sendCreated = (res, data, message = 'Created successfully') =>
  sendSuccess(res, data, message, 201);

const sendUpdated = (res, data, message = 'Updated successfully') =>
  sendSuccess(res, data, message, 200);

const sendDeleted = (res, message = 'Deleted successfully') =>
  sendSuccess(res, null, message, 200);

module.exports = { sendSuccess, sendCreated, sendUpdated, sendDeleted };
