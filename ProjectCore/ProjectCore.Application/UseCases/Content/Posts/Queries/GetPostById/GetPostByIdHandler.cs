using ProjectCore.Application.Abstractions.Messaging;
using ProjectCore.Domain.Errors;
using MediatR;
using ProjectCore.Application.Dtos.Content;
using ProjectCore.Application.Interfaces;
using ProjectCore.Application.Mappings;
using ProjectCore.Domain.Exceptions;
using ProjectCore.Domain.Interfaces.Content;

namespace ProjectCore.Application.UseCases.Content.Posts.Queries.GetPostById;

public sealed class GetPostByIdHandler(IPostRepository postRepository, IMediaUrlResolver mediaUrls) : IQueryHandler<GetPostByIdQuery, PostDetailDto>
{
    public async Task<PostDetailDto> Handle(GetPostByIdQuery query, CancellationToken cancellationToken)
    {
        var post = await postRepository.GetByIdAsync(query.Id, cancellationToken)
                   ?? throw new ContentNotFoundException(ErrorCodes.Post.NotFound);
        return post.ToDetail(mediaUrls);
    }
}
