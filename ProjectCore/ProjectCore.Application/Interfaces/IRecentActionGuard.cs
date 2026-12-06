namespace ProjectCore.Application.Interfaces;

/// <summary>De-duplicates repeated counter hits (views, downloads) from the same client within a time window.</summary>
public interface IRecentActionGuard
{
    /// <summary>Returns true the first time <paramref name="key"/> is seen within <paramref name="window"/>, false afterwards.</summary>
    bool TryRegister(string key, TimeSpan window);
}
