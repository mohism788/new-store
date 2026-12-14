using Store.Domain.Orders;

namespace Store.Application.Abstractions;

/// <summary>
/// One way of paying. Cash on delivery is the only one today.
/// To add card or wallet payments, implement this interface and register it in DI.
/// </summary>
public interface IPaymentProvider
{
    PaymentMethod Method { get; }

    /// <summary>
    /// Called right after the order is saved. Online providers return a URL to send the customer to;
    /// cash on delivery returns no URL because nothing has to happen until the courier arrives.
    /// </summary>
    Task<PaymentStartResult> StartAsync(Order order, CancellationToken ct = default);
}

public record PaymentStartResult(PaymentStatus Status, string? RedirectUrl = null);
