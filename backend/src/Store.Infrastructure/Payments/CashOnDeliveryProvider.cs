using Store.Application.Abstractions;
using Store.Domain.Orders;

namespace Store.Infrastructure.Payments;

/// <summary>The customer pays the courier. Nothing happens online; the order waits for confirmation.</summary>
public class CashOnDeliveryProvider : IPaymentProvider
{
    public PaymentMethod Method => PaymentMethod.CashOnDelivery;

    public Task<PaymentStartResult> StartAsync(Order order, CancellationToken ct = default) =>
        Task.FromResult(new PaymentStartResult(PaymentStatus.Pending));
}
