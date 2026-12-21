using ProjectCore.Domain.Interfaces;

namespace ProjectCore.Domain.Interfaces.RoleRepository
{
    public class RoleSearch : SearchBase
    {
        public string? Name { get; set; }
        public string? Description { get; set; }
    }
}
