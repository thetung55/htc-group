using ProjectCore.Infrastructure.Persistence;

namespace ProjectCore.Tests.Persistence;

public sealed class PostgresConnectionStringTests
{
    [Fact]
    public void FromUrl_ParsesNeonUrlWithChannelBinding()
    {
        var cs = PostgresConnectionString.FromUrl(
            "postgresql://neondb_owner:secret%21pass@ep-cool-host.ap-southeast-1.aws.neon.tech/neondb?sslmode=require&channel_binding=require");

        Assert.Contains("Host=ep-cool-host.ap-southeast-1.aws.neon.tech", cs);
        Assert.Contains("Database=neondb", cs);
        Assert.Contains("Username=neondb_owner", cs);
        Assert.Contains("Password=secret!pass", cs);
        Assert.Contains("SSL Mode=Require", cs);
        Assert.Contains("Channel Binding=Require", cs);
    }
}
