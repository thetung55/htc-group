using MediatR;
using ProjectCore.Application.Dtos.Content;

namespace ProjectCore.Application.UseCases.Content.Posts.Queries.GetPostById;

public sealed class GetPostByIdQuery : IRequest<PostDetailDto>
{
    public Guid Id { get; init; }
}
