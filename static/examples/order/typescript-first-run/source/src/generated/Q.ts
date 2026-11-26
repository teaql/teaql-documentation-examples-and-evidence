import { TeaQLClient } from '../teaql-ts';
import { CommercePlatformRequest } from './requests/CommercePlatformRequest';
import { OrderStatusRequest } from './requests/OrderStatusRequest';
import { CustomerOrderRequest } from './requests/CustomerOrderRequest';
import { OrderItemRequest } from './requests/OrderItemRequest';

export class Q {
    static commercePlatforms(): CommercePlatformRequest {
        return new CommercePlatformRequest(false);
    }

    static commercePlatformsWithMinimalFields(): CommercePlatformRequest {
        return new CommercePlatformRequest(true);
    }
    static orderStatuses(): OrderStatusRequest {
        return new OrderStatusRequest(false);
    }

    static orderStatusesWithMinimalFields(): OrderStatusRequest {
        return new OrderStatusRequest(true);
    }
    static customerOrders(): CustomerOrderRequest {
        return new CustomerOrderRequest(false);
    }

    static customerOrdersWithMinimalFields(): CustomerOrderRequest {
        return new CustomerOrderRequest(true);
    }
    static orderItems(): OrderItemRequest {
        return new OrderItemRequest(false);
    }

    static orderItemsWithMinimalFields(): OrderItemRequest {
        return new OrderItemRequest(true);
    }
}