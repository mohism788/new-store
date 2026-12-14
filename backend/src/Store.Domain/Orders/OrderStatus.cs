namespace Store.Domain.Orders;

public enum OrderStatus
{
    New = 0,
    Confirmed = 1,
    Shipped = 2,
    Delivered = 3,
    Cancelled = 4,
}

public enum PaymentMethod
{
    CashOnDelivery = 0,
    // Add online methods here later (e.g. Card, Wallet) and implement IPaymentProvider for them.
}

public enum PaymentStatus
{
    Pending = 0,
    Paid = 1,
    Refunded = 2,
}
