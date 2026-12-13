import Notification from "../models/Notification.js";
import { emitToUser } from "../sockets/socket.js";

/**
 * Persists a notification in MongoDB and broadcasts it over Socket.IO.
 */
export const createNotification = async ({
  userId,
  title,
  message,
  type = "SYSTEM",
  relatedOrder = null,
}) => {
  const notification = await Notification.create({
    user: userId,
    title,
    message,
    type,
    relatedOrder,
  });

  emitToUser(userId, "notification:new", notification);
  return notification;
};
