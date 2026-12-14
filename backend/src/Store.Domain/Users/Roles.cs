namespace Store.Domain.Users;

/// <summary>Admin panel roles. Owners can manage partners; partners manage the store.</summary>
public static class Roles
{
    public const string Owner = "Owner";
    public const string Partner = "Partner";
    public const string Any = Owner + "," + Partner;
}
